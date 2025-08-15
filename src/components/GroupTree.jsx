import React, { useCallback, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import ListItem from './ListItem';

/**
 * Utilities to manage hierarchical groups.
 */
function splitGroupPath(groupValue) {
  if (!groupValue) return [];
  return String(groupValue).split(/\s*[/:>]+\s*/).filter(Boolean);
}
function buildGroupTree(elements) {
  const root = { name: 'root', path: [], children: new Map(), items: [] };
  (elements || []).forEach(el => {
    const parts = splitGroupPath(el.group);
    if (parts.length === 0) { root.items.push(el); return; }
    let node = root; const currentPath = [];
    parts.forEach(part => {
      currentPath.push(part);
      if (!node.children.has(part)) node.children.set(part, { name: part, path: [...currentPath], children: new Map(), items: [] });
      node = node.children.get(part);
    });
    node.items.push(el);
  });
  return root;
}

/**
 * GroupTree
 * Renders nested group dropdowns with smooth open/close animation.
 */
export default function GroupTree({ elements, onEdit, onDelete }) {
  const root = useMemo(() => buildGroupTree(elements), [elements]);
  const [expanded, setExpanded] = useState(() => new Set(['__ungrouped__']));
  const toggle = useCallback((key) => {
    setExpanded(prev => { const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next; });
  }, []);

  const renderGroups = (node, parentKey = '', isRoot = false) => {
    const entries = Array.from(node.children.values());
    return (
      <div className="space-y-4">
        {isRoot && node.items.length > 0 && (
          <div>
            <div onClick={() => toggle('__ungrouped__')} className="p-3 border rounded-md flex items-center justify-between hover:bg-gray-100 transition-colors cursor-pointer">
              <div className="flex items-center gap-2">
                {expanded.has('__ungrouped__') ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}<span className="font-bold text-base">Sans groupe</span>
              </div>
              <div className="text-gray-500 text-xs">{node.items.length} élément(s)</div>
            </div>
            <div className={`mt-2 ml-4 space-y-4 collapse ${expanded.has('__ungrouped__') ? 'open' : ''}`}>
              {expanded.has('__ungrouped__') && node.items.map(el => (
                <ListItem key={el.id} item={el} onEdit={onEdit} onDelete={onDelete} />
              ))}
            </div>
          </div>
        )}
        {entries.map(child => {
          const key = (parentKey ? parentKey + ' / ' : '') + child.name;
          const isOpen = expanded.has(key);
          const groupsCount = child.children.size;
          const itemsCount = child.items.length;
          return (
            <div key={key}>
              <div onClick={() => toggle(key)} className="p-3 border rounded-md flex items-center justify-between hover:bg-gray-100 transition-colors cursor-pointer">
                <div className="flex items-center gap-2">
                  {isOpen ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}
                  <span className="font-bold text-base">{child.name}</span>
                </div>
                <div className="text-gray-500 text-xs">{groupsCount > 0 ? `${groupsCount} groupe(s)` : ''}{groupsCount > 0 && itemsCount > 0 ? ' · ' : ''}{itemsCount > 0 ? `${itemsCount} élément(s)` : ''}</div>
              </div>
              <div className={`mt-2 ml-4 space-y-4 collapse ${isOpen ? 'open' : ''}`}>
                {isOpen && renderGroups(child, key)}
                {isOpen && child.items.map(el => (
                  <ListItem key={el.id} item={el} onEdit={onEdit} onDelete={onDelete} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">{renderGroups(root, '', true)}</div>
  );
}


