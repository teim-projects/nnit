"""Train only on genuine, customer-level historical churn labels supplied by the business.

CSV must contain churn_label (0=retained, 1=churned) and the numeric feature columns below.
This script intentionally refuses tiny or single-class datasets; it never creates labels.
"""
import argparse
import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = ['recency_days', 'frequency_90d', 'revenue_trend_pct', 'engagement_count_90d', 'followup_count_90d', 'tenure_days']


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--csv', required=True, help='CSV with verified churn_label and feature columns')
    parser.add_argument('--output', default='customer_intelligence/ml/churn_logistic_regression.joblib')
    args = parser.parse_args()
    df = pd.read_csv(args.csv)
    missing = [c for c in ['snapshot_date', 'churn_label', *FEATURES] if c not in df.columns]
    if missing:
        raise SystemExit(f'Missing required columns: {missing}')
    df = df[['snapshot_date', 'churn_label', *FEATURES]].dropna(subset=['snapshot_date', 'churn_label'])
    df['snapshot_date'] = pd.to_datetime(df['snapshot_date'], errors='coerce')
    df = df.dropna(subset=['snapshot_date']).sort_values('snapshot_date')
    df['churn_label'] = df['churn_label'].astype(int)
    if not set(df['churn_label'].unique()).issubset({0, 1}):
        raise SystemExit('churn_label must contain only 0 (retained) and 1 (churned).')
    counts = df['churn_label'].value_counts()
    if len(df) < 30 or len(counts) < 2 or counts.min() < 10:
        raise SystemExit(f'Insufficient labelled data: need >=30 rows and >=10 examples per class; got {len(df)} rows, {counts.to_dict()}.')
    split_at = int(len(df) * 0.75)
    train_df, test_df = df.iloc[:split_at], df.iloc[split_at:]
    if train_df['churn_label'].nunique() < 2 or test_df['churn_label'].nunique() < 2:
        raise SystemExit('Chronological split does not contain both classes in train and test. Collect more dated labelled snapshots.')
    X_train, y_train = train_df[FEATURES], train_df['churn_label']
    X_test, y_test = test_df[FEATURES], test_df['churn_label']
    pipeline = Pipeline([('imputer', SimpleImputer(strategy='median')), ('scale', StandardScaler()), ('model', LogisticRegression(max_iter=1000, class_weight='balanced'))])
    pipeline.fit(X_train, y_train)
    prob = pipeline.predict_proba(X_test)[:, 1]
    pred = (prob >= 0.5).astype(int)
    metrics = {
        'train_rows': int(len(y_train)), 'test_rows': int(len(y_test)), 'validation': 'chronological holdout (last 25%)', 'accuracy': accuracy_score(y_test, pred),
        'precision': precision_score(y_test, pred, zero_division=0),
        'recall': recall_score(y_test, pred, zero_division=0),
        'f1': f1_score(y_test, pred, zero_division=0),
        'roc_auc': roc_auc_score(y_test, prob),
        'class_counts': {str(k): int(v) for k, v in counts.items()},
        'classification_report': classification_report(y_test, pred, output_dict=True, zero_division=0),
    }
    out = Path(args.output); out.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({'pipeline': pipeline, 'features': FEATURES, 'metrics': metrics}, out)
    print(json.dumps({'model_path': str(out), 'metrics': metrics}, indent=2))

if __name__ == '__main__':
    main()
