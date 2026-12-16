import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, Plus, Edit, Trash2, Save, X, Eye } from 'lucide-react';
import { getTaxDocumentTemplates, saveTaxDocumentTemplate, deleteTaxDocumentTemplate } from '../services/TaxFilingService';
import ConfirmDialog from '../components/common/ConfirmDialog';

const TaxDocumentTemplates: React.FC = () => {
  // const navigate = useNavigate();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [businessType, setBusinessType] = useState<'individual' | 'corporate'>('individual');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    businessType: 'individual' as 'individual' | 'corporate',
    documentType: '',
    fields: [] as any[]
  });
  const [newField, setNewField] = useState({
    name: '',
    type: 'text' as 'text' | 'number' | 'date' | 'currency' | 'boolean',
    required: false,
    defaultValue: '',
    description: ''
  });

  // 申告書テンプレートの取得
  useEffect(() => {
    fetchTemplates();
  }, [businessType]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const data = await getTaxDocumentTemplates(businessType);
      setTemplates(data);
    } catch (error) {
      console.error('テンプレートの取得に失敗しました:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = async () => {
    if (!newTemplate.name || !newTemplate.documentType) {
      alert('テンプレート名と書類タイプを入力してください。');
      return;
    }

    try {
      await saveTaxDocumentTemplate({
        name: newTemplate.name,
        businessType: newTemplate.businessType,
        documentType: newTemplate.documentType,
        fields: newTemplate.fields
      });

      // フォームをリセット
      setNewTemplate({
        name: '',
        businessType: 'individual',
        documentType: '',
        fields: []
      });

      setShowCreateForm(false);
      fetchTemplates();
      alert('テンプレートを作成しました。');
    } catch (error) {
      console.error('テンプレートの作成に失敗しました:', error);
      alert('テンプレートの作成に失敗しました。');
    }
  };

  const handleUpdateTemplate = async () => {
    if (!editingTemplate.name || !editingTemplate.documentType) {
      alert('テンプレート名と書類タイプを入力してください。');
      return;
    }

    try {
      await saveTaxDocumentTemplate({
        name: editingTemplate.name,
        businessType: editingTemplate.businessType,
        documentType: editingTemplate.documentType,
        fields: editingTemplate.fields
      });

      setEditingTemplate(null);
      fetchTemplates();
      alert('テンプレートを更新しました。');
    } catch (error) {
      console.error('テンプレートの更新に失敗しました:', error);
      alert('テンプレートの更新に失敗しました。');
    }
  };

  const [deleteTemplateTarget, setDeleteTemplateTarget] = useState<{ id: string; name?: string } | null>(null);
  const [isDeletingTemplate, setIsDeletingTemplate] = useState(false);

  const handleDeleteTemplate = (templateId: string) => {
    const target = templates.find(t => t.id === templateId);
    setDeleteTemplateTarget({ id: templateId, name: target?.name });
  };

  const handleConfirmDeleteTemplate = async () => {
    if (!deleteTemplateTarget) return;
    setIsDeletingTemplate(true);
    try {
      await deleteTaxDocumentTemplate(deleteTemplateTarget.id);
      setDeleteTemplateTarget(null);
      fetchTemplates();
      alert('テンプレートを削除しました。');
    } catch (error) {
      console.error('テンプレートの削除に失敗しました:', error);
      alert('テンプレートの削除に失敗しました。');
    } finally {
      setIsDeletingTemplate(false);
    }
  };

  const handleAddField = () => {
    if (!newField.name) {
      alert('フィールド名を入力してください。');
      return;
    }

    setNewTemplate({
      ...newTemplate,
      fields: [...newTemplate.fields, { ...newField, id: Date.now().toString() }]
    });

    setNewField({
      name: '',
      type: 'text',
      required: false,
      defaultValue: '',
      description: ''
    });
  };

  const handleAddFieldToEditing = () => {
    if (!newField.name) {
      alert('フィールド名を入力してください。');
      return;
    }

    setEditingTemplate({
      ...editingTemplate,
      fields: [...editingTemplate.fields, { ...newField, id: Date.now().toString() }]
    });

    setNewField({
      name: '',
      type: 'text',
      required: false,
      defaultValue: '',
      description: ''
    });
  };

  const handleRemoveField = (fieldId: string) => {
    setNewTemplate({
      ...newTemplate,
      fields: newTemplate.fields.filter(field => field.id !== fieldId)
    });
  };

  const handleRemoveFieldFromEditing = (fieldId: string) => {
    setEditingTemplate({
      ...editingTemplate,
      fields: editingTemplate.fields.filter((field: any) => field.id !== fieldId)
    });
  };

  const handleViewTemplate = (template: any) => {
    // テンプレートの詳細表示ロジックをここに実装
    console.log('テンプレートを表示:', template);
  };

  // const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-5 py-3">
        <div className="flex items-center mb-6">
          <Link to="/tax-filing-support" className="mr-4">
            <ArrowLeft className="w-6 h-6 text-text-muted hover:text-text-main" />
          </Link>
          <h1 className="text-2xl font-bold text-text-main">申告書テンプレート</h1>
        </div>

        <div className="bg-surface rounded-xl shadow-sm border border-border p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-muted mb-2">業態選択</label>
              <div className="flex space-x-4">
                <button
                  onClick={() => setBusinessType('individual')}
                  className={`px-4 py-2 rounded-md ${businessType === 'individual'
                    ? 'bg-primary text-white'
                    : 'bg-surface-highlight text-text-muted hover:bg-border'
                    }`}
                >
                  個人事業主
                </button>
                <button
                  onClick={() => setBusinessType('corporate')}
                  className={`px-4 py-2 rounded-md ${businessType === 'corporate'
                    ? 'bg-primary text-white'
                    : 'bg-surface-highlight text-text-muted hover:bg-border'
                    }`}
                >
                  法人
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowCreateForm(true)}
              className="btn-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 text-sm font-medium flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              テンプレートを作成
            </button>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-text-muted">データを読み込んでいます...</p>
            </div>
          ) : (
            <>
              <div className="block md:hidden space-y-4">
                {templates.length > 0 ? (
                  templates.map((template) => (
                    <div key={template.id} className="bg-surface p-4 rounded-lg shadow-sm border border-border">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center">
                          <FileText className="h-5 w-5 text-text-muted mr-3" />
                          <div>
                            <div className="font-medium text-text-main">{template.name}</div>
                            <div className="text-sm text-text-muted">
                              {template.business_type === 'individual' ? '個人事業主' : '法人'}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center mt-2 mb-3 text-sm">
                        <span className="text-text-muted">書類タイプ:</span>
                        <span className="text-text-main">{template.document_type}</span>
                      </div>

                      <div className="flex justify-between items-center mb-3 text-sm">
                        <span className="text-text-muted">フィールド数:</span>
                        <span className="text-text-main">{template.fields?.length || 0} フィールド</span>
                      </div>

                      <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
                        <button
                          onClick={() => handleViewTemplate(template)}
                          className="tbl-mobile-btn"
                          aria-label="表示"
                          title="表示"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setEditingTemplate({ ...template, businessType: template.business_type })}
                          className="tbl-mobile-btn"
                          aria-label="編集"
                          title="編集"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteTemplate(template.id)}
                          className="tbl-mobile-btn-danger"
                          aria-label="削除"
                          title="削除"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-text-muted">
                    <FileText className="mx-auto h-12 w-12 text-text-muted" />
                    <h3 className="mt-2 text-sm font-medium text-text-main">テンプレートが見つかりません</h3>
                    <p className="mt-1 text-sm text-text-muted">まだテンプレートが作成されていません。</p>
                  </div>
                )}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full divide-y divide-border">
                  <thead className="bg-surface-highlight">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">テンプレート名</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">書類タイプ</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">フィールド数</th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-text-muted uppercase tracking-wider">操作</th>
                    </tr>
                  </thead>
                  <tbody className="bg-surface divide-y divide-border">
                    {templates.length > 0 ? (
                      templates.map((template) => (
                        <tr key={template.id} className="hover:bg-surface-highlight/50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <FileText className="h-5 w-5 text-text-muted mr-3" />
                              <div>
                                <div className="text-sm font-medium text-text-main">{template.name}</div>
                                <div className="text-sm text-text-muted">
                                  {template.business_type === 'individual' ? '個人事業主' : '法人'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">
                            {template.document_type}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">
                            {template.fields?.length || 0} フィールド
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleViewTemplate(template)}
                                className="tbl-btn"
                              >
                                表示
                              </button>
                              <button
                                onClick={() => setEditingTemplate({ ...template, businessType: template.business_type })}
                                className="tbl-btn"
                              >
                                編集
                              </button>
                              <button
                                onClick={() => handleDeleteTemplate(template.id)}
                                className="tbl-btn-danger"
                              >
                                削除
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center">
                          <FileText className="mx-auto h-12 w-12 text-text-muted" />
                          <h3 className="mt-2 text-sm font-medium text-text-main">テンプレートが見つかりません</h3>
                          <p className="mt-1 text-sm text-text-muted">まだテンプレートが作成されていません。</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>

      {/* テンプレート作成モーダル */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-surface rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl border border-border">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-text-main">テンプレートを作成</h2>
                <button
                  onClick={() => {
                    setShowCreateForm(false);
                    setNewTemplate({
                      name: '',
                      businessType: 'individual',
                      documentType: '',
                      fields: []
                    });
                  }}
                  className="p-2 rounded-lg hover:bg-surface-highlight transition-colors"
                >
                  <X className="w-5 h-5 text-text-muted" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-muted mb-1">テンプレート名</label>
                  <input
                    type="text"
                    value={newTemplate.name}
                    onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                    placeholder="例: 確定申告書A"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-muted mb-1">業態</label>
                  <div className="flex space-x-4">
                    <button
                      onClick={() => setNewTemplate({ ...newTemplate, businessType: 'individual' })}
                      className={`px-4 py-2 rounded-md ${newTemplate.businessType === 'individual'
                        ? 'bg-primary text-white'
                        : 'bg-surface-highlight text-text-muted hover:bg-border'
                        }`}
                    >
                      個人事業主
                    </button>
                    <button
                      onClick={() => setNewTemplate({ ...newTemplate, businessType: 'corporate' })}
                      className={`px-4 py-2 rounded-md ${newTemplate.businessType === 'corporate'
                        ? 'bg-primary text-white'
                        : 'bg-surface-highlight text-text-muted hover:bg-border'
                        }`}
                    >
                      法人
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-muted mb-1">書類タイプ</label>
                  <input
                    type="text"
                    value={newTemplate.documentType}
                    onChange={(e) => setNewTemplate({ ...newTemplate, documentType: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                    placeholder="例: 確定申告書"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-muted mb-1">フィールド</label>
                  <div className="space-y-3 mb-3 p-3 border border-border rounded-md bg-background/50">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newField.name}
                        onChange={(e) => setNewField({ ...newField, name: e.target.value })}
                        className="px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                        placeholder="フィールド名"
                      />
                      <select
                        value={newField.type}
                        onChange={(e) => setNewField({ ...newField, type: e.target.value as any })}
                        className="px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                      >
                        <option value="text">テキスト</option>
                        <option value="number">数値</option>
                        <option value="date">日付</option>
                        <option value="currency">通貨</option>
                        <option value="boolean">真偽値</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newField.defaultValue}
                        onChange={(e) => setNewField({ ...newField, defaultValue: e.target.value })}
                        className="px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                        placeholder="デフォルト値（オプション）"
                      />
                      <input
                        type="text"
                        value={newField.description}
                        onChange={(e) => setNewField({ ...newField, description: e.target.value })}
                        className="px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                        placeholder="説明（オプション）"
                      />
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="required"
                        checked={newField.required}
                        onChange={(e) => setNewField({ ...newField, required: e.target.checked })}
                        className="rounded border-border text-primary focus:ring-primary bg-background"
                      />
                      <label htmlFor="required" className="ml-2 text-sm text-text-muted">
                        必須フィールド
                      </label>
                    </div>
                    <button
                      onClick={handleAddField}
                      className="w-full px-3 py-2 bg-primary text-white rounded-md hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      フィールドを追加
                    </button>
                  </div>

                  {newTemplate.fields.length > 0 && (
                    <div className="border border-border rounded-md p-3">
                      <h3 className="text-sm font-medium text-text-main mb-2">追加されたフィールド</h3>
                      <ul className="space-y-2">
                        {newTemplate.fields.map((field: any) => (
                          <li key={field.id} className="flex items-center justify-between bg-surface-highlight p-2 rounded">
                            <div>
                              <span className="font-medium text-text-main">{field.name}</span>
                              <span className="text-xs text-text-muted ml-2">
                                ({field.type}) {field.required ? '必須' : '任意'}
                              </span>
                              {field.defaultValue && (
                                <span className="text-xs text-text-muted ml-2">
                                  デフォルト: {field.defaultValue}
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => handleRemoveField(field.id)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => {
                      setShowCreateForm(false);
                      setNewTemplate({
                        name: '',
                        businessType: 'individual',
                        documentType: '',
                        fields: []
                      });
                    }}
                    className="px-4 py-2 border border-border rounded-md text-text-muted hover:bg-surface-highlight focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    キャンセル
                  </button>
                  <button
                    onClick={handleCreateTemplate}
                    className="btn-primary focus:outline-none focus:ring-2 focus:ring-primary flex items-center"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    保存
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* テンプレート編集モーダル */}
      {editingTemplate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-surface rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl border border-border">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-text-main">テンプレートを編集</h2>
                <button
                  onClick={() => setEditingTemplate(null)}
                  className="p-2 rounded-lg hover:bg-surface-highlight transition-colors"
                >
                  <X className="w-5 h-5 text-text-muted" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-muted mb-1">テンプレート名</label>
                  <input
                    type="text"
                    value={editingTemplate.name}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                    placeholder="例: 確定申告書A"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-muted mb-1">業態</label>
                  <div className="flex space-x-4">
                    <button
                      onClick={() => setEditingTemplate({ ...editingTemplate, businessType: 'individual' })}
                      className={`px-4 py-2 rounded-md ${editingTemplate.businessType === 'individual'
                        ? 'bg-primary text-white'
                        : 'bg-surface-highlight text-text-muted hover:bg-border'
                        }`}
                    >
                      個人事業主
                    </button>
                    <button
                      onClick={() => setEditingTemplate({ ...editingTemplate, businessType: 'corporate' })}
                      className={`px-4 py-2 rounded-md ${editingTemplate.businessType === 'corporate'
                        ? 'bg-primary text-white'
                        : 'bg-surface-highlight text-text-muted hover:bg-border'
                        }`}
                    >
                      法人
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-muted mb-1">書類タイプ</label>
                  <input
                    type="text"
                    value={editingTemplate.documentType}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, documentType: e.target.value })}
                    className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                    placeholder="例: 確定申告書"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-muted mb-1">フィールド</label>
                  <div className="space-y-3 mb-3 p-3 border border-border rounded-md bg-background/50">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newField.name}
                        onChange={(e) => setNewField({ ...newField, name: e.target.value })}
                        className="px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                        placeholder="フィールド名"
                      />
                      <select
                        value={newField.type}
                        onChange={(e) => setNewField({ ...newField, type: e.target.value as any })}
                        className="px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                      >
                        <option value="text">テキスト</option>
                        <option value="number">数値</option>
                        <option value="date">日付</option>
                        <option value="currency">通貨</option>
                        <option value="boolean">真偽値</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newField.defaultValue}
                        onChange={(e) => setNewField({ ...newField, defaultValue: e.target.value })}
                        className="px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                        placeholder="デフォルト値（オプション）"
                      />
                      <input
                        type="text"
                        value={newField.description}
                        onChange={(e) => setNewField({ ...newField, description: e.target.value })}
                        className="px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-text-main"
                        placeholder="説明（オプション）"
                      />
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="required-edit"
                        checked={newField.required}
                        onChange={(e) => setNewField({ ...newField, required: e.target.checked })}
                        className="rounded border-border text-primary focus:ring-primary bg-background"
                      />
                      <label htmlFor="required-edit" className="ml-2 text-sm text-text-muted">
                        必須フィールド
                      </label>
                    </div>
                    <button
                      onClick={handleAddFieldToEditing}
                      className="w-full px-3 py-2 bg-primary text-white rounded-md hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      フィールドを追加
                    </button>
                  </div>

                  {editingTemplate.fields.length > 0 && (
                    <div className="border border-border rounded-md p-3">
                      <h3 className="text-sm font-medium text-text-main mb-2">追加されたフィールド</h3>
                      <ul className="space-y-2">
                        {editingTemplate.fields.map((field: any) => (
                          <li key={field.id} className="flex items-center justify-between bg-surface-highlight p-2 rounded">
                            <div>
                              <span className="font-medium text-text-main">{field.name}</span>
                              <span className="text-xs text-text-muted ml-2">
                                ({field.type}) {field.required ? '必須' : '任意'}
                              </span>
                              {field.defaultValue && (
                                <span className="text-xs text-text-muted ml-2">
                                  デフォルト: {field.defaultValue}
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => handleRemoveFieldFromEditing(field.id)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => setEditingTemplate(null)}
                    className="px-4 py-2 border border-border rounded-md text-text-muted hover:bg-surface-highlight focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    キャンセル
                  </button>
                  <button
                    onClick={handleUpdateTemplate}
                    className="btn-primary focus:outline-none focus:ring-2 focus:ring-primary flex items-center"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    更新
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={deleteTemplateTarget !== null}
        title="テンプレートを削除しますか？"
        message={
          deleteTemplateTarget?.name
            ? `「${deleteTemplateTarget.name}」を削除します。\nこの操作は取り消せません。`
            : 'このテンプレートを削除します。\nこの操作は取り消せません。'
        }
        confirmLabel="削除する"
        isLoading={isDeletingTemplate}
        onConfirm={handleConfirmDeleteTemplate}
        onCancel={() => setDeleteTemplateTarget(null)}
      />
    </div>
  );
};

export default TaxDocumentTemplates;