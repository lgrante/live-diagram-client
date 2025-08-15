import React, { useEffect, useMemo, useState } from 'react';
import { Button, FormControl, FormLabel, IconButton, Input, Select, Textarea } from '@chakra-ui/react';
import { PlusCircle, Trash2, X } from 'lucide-react';

/**
 * EditPanel
 * Right-side sliding panel to edit an element or a relation.
 * Props:
 * - item, onClose, onSave, allElements, data, setData
 */
export default function EditPanel({ item, onClose, onSave, allElements, data, setData }) {
  const [editedItem, setEditedItem] = useState(item);
  const readOnlyBg = 'var(--bg-muted)';

  useEffect(() => {
    const handleKeyDown = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    let nextValue = value;
    if (type === 'number') {
      if (value === '') {
        nextValue = undefined;
      } else {
        const parsed = parseInt(value, 10);
        nextValue = Number.isNaN(parsed) ? undefined : parsed;
      }
    }
    setEditedItem(prev => ({ ...prev, [name]: nextValue }));
  };

  const handleContentListChange = (sectionIndex, valueIndex, field, value) => {
    const currentList = Array.isArray(editedItem.content_list) ? editedItem.content_list : [];
    const newContentList = currentList.map(sec => ({ ...sec }));
    if (!newContentList[sectionIndex]) newContentList[sectionIndex] = { label: '', values: [] };
    const values = Array.isArray(newContentList[sectionIndex].values) ? [...newContentList[sectionIndex].values] : [];
    const currentItem = values[valueIndex] || {};
    values[valueIndex] = { ...currentItem, [field]: value };
    newContentList[sectionIndex] = { ...newContentList[sectionIndex], values };
    setEditedItem(prev => ({ ...prev, content_list: newContentList }));
  };

  const handleContentSectionLabelChange = (sectionIndex, value) => {
    const list = Array.isArray(editedItem.content_list) ? editedItem.content_list : [];
    const newContentList = list.map(sec => ({ ...sec }));
    if (!newContentList[sectionIndex]) return;
    newContentList[sectionIndex] = { ...newContentList[sectionIndex], label: value };
    setEditedItem(prev => ({ ...prev, content_list: newContentList }));
  };

  const addContentListItem = (sectionIndex) => {
    const list = Array.isArray(editedItem.content_list) ? editedItem.content_list : [];
    const newContentList = list.map(sec => ({ ...sec }));
    if (!newContentList[sectionIndex]) newContentList[sectionIndex] = { label: '', values: [] };
    const values = Array.isArray(newContentList[sectionIndex].values) ? [...newContentList[sectionIndex].values] : [];
    values.push({ label: 'Nouveau', subtitle: '' });
    newContentList[sectionIndex] = { ...newContentList[sectionIndex], values };
    setEditedItem(prev => ({ ...prev, content_list: newContentList }));
  };

  const removeContentListItem = (sectionIndex, valueIndex) => {
    const list = Array.isArray(editedItem.content_list) ? editedItem.content_list : [];
    const newContentList = list.map(sec => ({ ...sec }));
    if (!newContentList[sectionIndex]) return;
    const values = Array.isArray(newContentList[sectionIndex].values) ? [...newContentList[sectionIndex].values] : [];
    if (valueIndex < 0 || valueIndex >= values.length) return;
    values.splice(valueIndex, 1);
    newContentList[sectionIndex] = { ...newContentList[sectionIndex], values };
    setEditedItem(prev => ({ ...prev, content_list: newContentList }));
  };

  const handleSave = () => {
    const isNewRelation = !('id' in item) && !data.relations.some(r => r.from === item.from && r.to === item.to);
    if (isNewRelation) {
      setData(prev => ({ ...prev, relations: [...prev.relations, editedItem] }));
      onClose();
    } else {
      onSave(editedItem);
    }
  };

  const isElement = 'id' in item;
  const isCreatingElement = isElement && /^new_element_/i.test(String(item.id || ''));

  const typeOptions = useMemo(() => {
    const set = new Set((allElements || []).map(el => el.type).filter(Boolean));
    return Array.from(set).sort();
  }, [allElements]);

  const groupOptions = useMemo(() => {
    const set = new Set((allElements || []).map(el => el.group).filter(Boolean));
    return Array.from(set).sort();
  }, [allElements]);

  const addContentSection = () => {
    const list = Array.isArray(editedItem.content_list) ? [...editedItem.content_list] : [];
    list.push({ label: '', values: [] });
    setEditedItem(prev => ({ ...prev, content_list: list }));
  };

  const renderField = (key, value) => {
    if (key === 'content_list' && Array.isArray(value)) {
      return (
        <div key={key} className="col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-gray-700 border-b pb-1">Liste de Contenu</h4>
            <Button onClick={addContentSection} size="sm" variant="outline" colorScheme="blue" leftIcon={<PlusCircle size={14}/>}>Ajouter une section</Button>
          </div>
          {(value || []).map((section, sIdx) => (
            <div key={sIdx} className="p-2 border rounded-md">
              <FormControl mb={3}>
                <FormLabel>Titre de section</FormLabel>
                <Input value={section.label || ''} onChange={(e) => handleContentSectionLabelChange(sIdx, e.target.value)} />
              </FormControl>
              {(Array.isArray(section.values) ? section.values : []).map((val, vIdx) => (
                <div key={vIdx} className="grid grid-cols-12 gap-4 items-center mb-1">
                  <div className="col-span-5">
                    <FormControl>
                      <FormLabel fontSize="xs" mb={1}>Label</FormLabel>
                      <Input size="md" value={val.label || ''} onChange={e => handleContentListChange(sIdx, vIdx, 'label', e.target.value)} />
                    </FormControl>
                  </div>
                  <div className="col-span-6">
                    <FormControl>
                      <FormLabel fontSize="xs" mb={1}>Sous-titre</FormLabel>
                      <Input size="md" value={val.subtitle || ''} onChange={e => handleContentListChange(sIdx, vIdx, 'subtitle', e.target.value)} />
                    </FormControl>
                  </div>
                  <div className="col-span-1 flex items-end">
                    <IconButton aria-label="Supprimer l'élément" size="md" variant="ghost" colorScheme="red" _hover={{ bg: 'color-mix(in oklab, var(--bg-surface), var(--danger-500) 12%)' }} icon={<Trash2 size={18}/>} onClick={() => removeContentListItem(sIdx, vIdx)} />
                  </div>
                </div>
              ))}
              <Button onClick={() => addContentListItem(sIdx)} size="md" colorScheme="blue" variant="ghost" _hover={{ bg: 'color-mix(in oklab, var(--bg-surface), var(--accent) 12%)' }} leftIcon={<PlusCircle size={16}/>}>Ajouter un item</Button>
            </div>
          ))}
        </div>
      );
    }
    if (key === 'html_content') {
      return (
        <div key={key} className="col-span-2">
          <FormControl>
            <FormLabel>html_content</FormLabel>
            <Textarea name={key} value={value || ''} onChange={handleChange} rows={6} fontFamily="mono" />
          </FormControl>
        </div>
      );
    }
    if (isElement && key === 'id') {
      return (
        <FormControl key={key} isReadOnly>
          <FormLabel>{key}</FormLabel>
          <Input name={key} value={value || ''} readOnly bg={readOnlyBg} />
        </FormControl>
      );
    }
    if (!isElement && (key === 'from' || key === 'to')) {
      return (
        <FormControl key={key}>
          <FormLabel>{key.charAt(0).toUpperCase() + key.slice(1)}</FormLabel>
          <Select name={key} value={value || ''} onChange={handleChange}>
            <option value="">-- Choisir un élément --</option>
            {allElements.map(el => <option key={el.id} value={el.id}>{el.title || el.id}</option>)}
          </Select>
        </FormControl>
      );
    }
    return (
      <FormControl key={key}>
        <FormLabel>{key.charAt(0).toUpperCase() + key.slice(1)}</FormLabel>
        <Input type={typeof value === 'number' ? 'number' : 'text'} name={key} value={value || ''} onChange={handleChange} />
      </FormControl>
    );
  };

  return (
    <div className="fixed inset-0 z-50" onWheel={(e) => { e.stopPropagation(); }}>
      <div className="side-panel-overlay visible" onClick={onClose} onWheel={(e) => { e.stopPropagation(); }}></div>
      <div className="side-panel open" onClick={(e) => e.stopPropagation()}>
        <header className="p-4 border-b flex justify-between items-center sticky top-0 z-10" style={{ backgroundColor: 'inherit', flexShrink: 0 }} onWheel={(e) => e.stopPropagation()}>
          <h3 className="text-lg font-bold">Éditer {isElement ? "l'Élément" : 'la Relation'}</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100"><X size={20}/></button>
        </header>
        <main className="panel-scroll p-6 grid grid-cols-2 gap-6" style={{ alignContent: 'start' }}>
          {isCreatingElement ? (
            <>
              <FormControl className="col-span-2">
                <FormLabel>Titre</FormLabel>
                <Input name="title" value={editedItem.title || ''} onChange={handleChange} size="md" />
              </FormControl>

              <FormControl>
                <FormLabel>Type</FormLabel>
                <Select name="type" value={editedItem.type || ''} onChange={handleChange} placeholder="Choisir un type" size="md">
                  {typeOptions.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </Select>
              </FormControl>

              <FormControl>
                <FormLabel>Groupe</FormLabel>
                <Select name="group" value={editedItem.group || ''} onChange={handleChange} placeholder="Sans groupe" size="md">
                  {groupOptions.map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </Select>
              </FormControl>

              <FormControl className="col-span-2">
                <FormLabel>Tags</FormLabel>
                <Input
                  placeholder="tag1, tag2, ..."
                  value={Array.isArray(editedItem.tags) ? editedItem.tags.join(', ') : ''}
                  onChange={(e) => {
                    const arr = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                    setEditedItem(prev => ({ ...prev, tags: arr }));
                  }}
                  size="md"
                />
              </FormControl>

              <FormControl>
                <FormLabel>Width (optionnel)</FormLabel>
                <Input type="number" name="width" value={typeof editedItem.width === 'number' ? editedItem.width : ''} onChange={handleChange} size="md" />
              </FormControl>
              <FormControl>
                <FormLabel>Height (optionnel)</FormLabel>
                <Input type="number" name="height" value={typeof editedItem.height === 'number' ? editedItem.height : ''} onChange={handleChange} size="md" />
              </FormControl>

              {renderField('content_list', Array.isArray(editedItem.content_list) ? editedItem.content_list : [])}
            </>
          ) : (
            Object.entries(editedItem).map(([key, value]) => renderField(key, value))
          )}
        </main>
        <footer className="p-6 border-t flex justify-end space-x-4 sticky bottom-0 bg-white z-10" style={{ backgroundColor: 'inherit', flexShrink: 0 }} onWheel={(e) => e.stopPropagation()}>
          <Button onClick={onClose} size="md" variant="ghost" color="var(--text-primary)" _hover={{ bg: 'color-mix(in oklab, var(--bg-muted), white 6%)', color: 'var(--text-primary)' }}>Annuler</Button>
          <Button onClick={handleSave} size="md" colorScheme="blue" _hover={{ bg: 'color-mix(in oklab, var(--accent), white 8%)' }}>Enregistrer</Button>
        </footer>
      </div>
    </div>
  );
}


