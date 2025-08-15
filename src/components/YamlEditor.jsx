import React from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { yaml as yamlLang } from '@codemirror/lang-yaml';
import { oneDark } from '@codemirror/theme-one-dark';

/**
 * YamlEditor
 * Thin wrapper around Ace for YAML editing.
 * Props:
 * - value: string
 * - onChange: (newValue: string) => void
 * - theme: 'light' | 'dark'
 * - height: string (css)
 */
export default function YamlEditor({ value, onChange, theme = 'light', height = '70vh' }) {
  const extensions = [yamlLang()];
  const cmTheme = theme === 'dark' ? oneDark : undefined;
  return (
    <div style={{ height, width: '100%' }}>
      <CodeMirror
        value={value}
        height={height}
        theme={cmTheme}
        extensions={extensions}
        basicSetup={{ lineNumbers: true, highlightActiveLine: true }}
        style={{ fontSize: '18px', lineHeight: '1.6' }}
        onChange={(val) => onChange(val)}
      />
    </div>
  );
}


