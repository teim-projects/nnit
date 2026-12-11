import logging
from django.core.cache import cache

logger = logging.getLogger(__name__)


def safe_cache_get(key, default=None):
    """Read from cache and fall back to default if cache backend errors."""
    try:
        value = cache.get(key)
        return default if value is None else value
    except Exception as exc:
        logger.debug("Cache get failed for %s: %s", key, exc)
        return default


def safe_cache_set(key, value, timeout=300):
    """Write to cache and ignore transient backend errors."""
    try:
        cache.set(key, value, timeout=timeout)
    except Exception as exc:
        logger.debug("Cache set failed for %s: %s", key, exc)


def safe_cache_delete(*keys):
    """Delete one or more cache keys safely."""
    try:
        clean_keys = [k for k in keys if k]
        if len(clean_keys) == 1:
            cache.delete(clean_keys[0])
        elif clean_keys:
            cache.delete_many(clean_keys)
    except Exception as exc:
        logger.debug("Cache delete failed for %s: %s", keys, exc)


def safe_cache_delete_pattern(pattern):
    """Delete keys matching a pattern when supported by the cache backend."""
    try:
        delete_pattern = getattr(cache, "delete_pattern", None)
        if callable(delete_pattern):
            delete_pattern(pattern)
    except Exception as exc:
        logger.debug("Cache delete_pattern failed for %s: %s", pattern, exc)
