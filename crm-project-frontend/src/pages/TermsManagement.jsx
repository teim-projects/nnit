import React, { useState, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  GripVertical,
  AlertCircle,
} from 'lucide-react';
import axios from 'axios';
import Swal from 'sweetalert2';

const BASE_API = import.meta.env.VITE_BASE_API_URL || '';

const AMC_TYPE_LABELS = {
  all: 'All AMC Types',
  non_comprehensive: 'Non-Comprehensive',
  comprehensive: 'Comprehensive',
  warranty: 'Warranty',
};

const TermsManagement = () => {
  const [activeTab, setActiveTab] = useState('quotation'); // 'quotation' | 'amc'
  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingTerm, setEditingTerm] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    sequence: 1,
    amc_type: 'all',
    is_active: true,
    is_default: false,
  });

  const apiEndpoint =
    activeTab === 'amc'
      ? `${BASE_API}/api/amc/terms/`
      : `${BASE_API}/api/quotation/terms/`;

  const getToken = () =>
    localStorage.getItem('access') ||
    localStorage.getItem('access_token') ||
    localStorage.getItem('token') ||
    '';

  useEffect(() => {
    fetchTerms();
  }, [activeTab]);

  const fetchTerms = async () => {
    setLoading(true);
    try {
      const response = await axios.get(apiEndpoint, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = Array.isArray(response.data) ? response.data : (response.data?.results || []);
      setTerms(data);
    } catch (error) {
      console.error('Error fetching terms:', error);
      Swal.fire('Error', 'Failed to fetch terms. Please try logging in again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (term = null) => {
    if (term) {
      setEditingTerm(term);
      setFormData({
        title: term.title,
        content: term.content,
        sequence: term.sequence,
        amc_type: term.amc_type || 'all',
        is_active: term.is_active,
        is_default: term.is_default,
      });
    } else {
      setEditingTerm(null);
      const maxSequence = terms.length > 0 ? Math.max(...terms.map((t) => t.sequence)) : 0;
      setFormData({
        title: '',
        content: '',
        sequence: maxSequence + 1,
        amc_type: 'all',
        is_active: true,
        is_default: activeTab === 'amc',
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingTerm(null);
    setFormData({
      title: '',
      content: '',
      sequence: 1,
      amc_type: 'all',
      is_active: true,
      is_default: false,
    });
  };

  const handleSave = async () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      Swal.fire('Validation Error', 'Title and Content are required', 'warning');
      return;
    }

    try {
      const config = {
        headers: { Authorization: `Bearer ${getToken()}` },
      };
      const payload =
        activeTab === 'amc'
          ? formData
          : {
              title: formData.title,
              content: formData.content,
              sequence: formData.sequence,
              is_active: formData.is_active,
              is_default: formData.is_default,
            };

      if (editingTerm) {
        await axios.patch(`${apiEndpoint}${editingTerm.id}/`, payload, config);
        Swal.fire('Success', 'Term updated successfully', 'success');
      } else {
        await axios.post(apiEndpoint, payload, config);
        Swal.fire('Success', 'Term created successfully', 'success');
      }

      fetchTerms();
      handleCloseDialog();
    } catch (error) {
      console.error('Error saving term:', error);
      Swal.fire('Error', 'Failed to save term', 'error');
    }
  };

  const handleDelete = async (termId) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'This will delete the term permanently',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it!',
    });

    if (result.isConfirmed) {
      try {
        await axios.delete(`${apiEndpoint}${termId}/`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        Swal.fire('Deleted!', 'Term has been deleted', 'success');
        fetchTerms();
      } catch (error) {
        console.error('Error deleting term:', error);
        Swal.fire('Error', 'Failed to delete term', 'error');
      }
    }
  };

  const handleToggleActive = async (term) => {
    try {
      await axios.patch(
        `${apiEndpoint}${term.id}/`,
        { is_active: !term.is_active },
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      fetchTerms();
    } catch (error) {
      console.error('Error toggling active status:', error);
      Swal.fire('Error', 'Failed to update status', 'error');
    }
  };

  const handleToggleDefault = async (term) => {
    try {
      await axios.patch(
        `${apiEndpoint}${term.id}/`,
        { is_default: !term.is_default },
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      fetchTerms();
    } catch (error) {
      console.error('Error toggling default status:', error);
      Swal.fire('Error', 'Failed to update default status', 'error');
    }
  };

  return (
    <div className="w-full py-8 px-4">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">
            Terms &amp; Conditions Management
          </h1>
          <p className="text-gray-600">
            {activeTab === 'amc'
              ? 'Create and manage master Terms & Conditions for AMC Agreements & PDFs'
              : 'Manage master Terms & Conditions for Quotations'}
          </p>
        </div>
        <button
          onClick={() => handleOpenDialog()}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition self-start sm:self-auto"
        >
          <Plus size={20} />
          {activeTab === 'amc' ? 'Add AMC Term' : 'Add New Term'}
        </button>
      </div>

      {/* Module Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('quotation')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
            activeTab === 'quotation'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Quotation Terms &amp; Conditions
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('amc')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
            activeTab === 'amc'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          AMC Agreement Terms &amp; Conditions
        </button>
      </div>

      {/* Stats Alert */}
      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-start gap-3">
        <AlertCircle className="text-blue-600 mt-0.5 shrink-0" size={20} />
        <div className="text-sm text-blue-800 space-y-1">
          <div>
            <strong>Total:</strong> {Array.isArray(terms) ? terms.length : 0} terms |{' '}
            <strong>Active:</strong> {Array.isArray(terms) ? terms.filter((t) => t.is_active).length : 0} |{' '}
            <strong>Default:</strong> {Array.isArray(terms) ? terms.filter((t) => t.is_default).length : 0}
          </div>
          {activeTab === 'amc' && (
            <div className="text-xs text-blue-700">
              Tip: Placeholders <code>{'{{START_DATE}}'}</code>, <code>{'{{END_DATE}}'}</code>,{' '}
              <code>{'{{TOTAL_COST}}'}</code>, and <code>{'{{AMOUNT_IN_WORDS}}'}</code> auto-fill from each AMC contract in the PDF.
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
          Loading terms...
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                  #
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Title
                </th>
                {activeTab === 'amc' && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    AMC Type
                  </th>
                )}
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Content Preview
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Active
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Default
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Array.isArray(terms) && terms.map((term) => (
                <tr key={term.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <GripVertical size={16} className="text-gray-400 cursor-move" />
                      <span className="text-sm font-semibold text-gray-900">
                        {term.sequence}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">
                      {term.title}
                    </div>
                  </td>
                  {activeTab === 'amc' && (
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-semibold rounded bg-indigo-50 text-indigo-700">
                        {AMC_TYPE_LABELS[term.amc_type] || term.amc_type || 'All AMC Types'}
                      </span>
                    </td>
                  )}
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-500 truncate max-w-md">
                      {term.content.substring(0, 100)}...
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => handleToggleActive(term)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        term.is_active ? 'bg-blue-600' : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          term.is_active ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <input
                      type="checkbox"
                      checked={term.is_default}
                      onChange={() => handleToggleDefault(term)}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleOpenDialog(term)}
                        className="text-blue-600 hover:text-blue-800 p-1"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(term.id)}
                        className="text-red-600 hover:text-red-800 p-1"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      {openDialog && (
        <div className="fixed inset-0 z-[1050] overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
              onClick={handleCloseDialog}
            />
            <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full p-6">
              <h2 className="text-2xl font-bold mb-6">
                {editingTerm
                  ? `Edit ${activeTab === 'amc' ? 'AMC ' : ''}Term`
                  : `Add New ${activeTab === 'amc' ? 'AMC ' : ''}Term`}
              </h2>

              <div className="space-y-4">
                <div className={activeTab === 'amc' ? 'grid grid-cols-2 gap-4' : ''}>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sequence Number
                    </label>
                    <input
                      type="number"
                      value={formData.sequence}
                      onChange={(e) =>
                        setFormData({ ...formData, sequence: parseInt(e.target.value, 10) || 1 })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  {activeTab === 'amc' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Applicable AMC Type
                      </label>
                      <select
                        value={formData.amc_type}
                        onChange={(e) => setFormData({ ...formData, amc_type: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      >
                        <option value="all">All AMC Types</option>
                        <option value="non_comprehensive">Non-Comprehensive</option>
                        <option value="comprehensive">Comprehensive</option>
                        <option value="warranty">Warranty</option>
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Content <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    rows={8}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div className="flex gap-6 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">Active</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_default}
                      onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      {activeTab === 'amc'
                        ? 'Include by Default in New AMC Contracts'
                        : 'Include by Default in New Quotations'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={handleCloseDialog}
                  className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  <X size={18} />
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  <Save size={18} />
                  {editingTerm ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TermsManagement;
