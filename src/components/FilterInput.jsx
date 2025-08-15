import React from 'react';
import { InputGroup, InputLeftElement, Input } from '@chakra-ui/react';
import { Search } from 'lucide-react';

/**
 * FilterInput
 * Simple search input that updates a parent-controlled query string.
 * Props:
 * - value: string
 * - onChange: (newValue: string) => void
 * - placeholder: string
 */
export default function FilterInput({ value, onChange, placeholder }) {
  return (
    <InputGroup>
      <InputLeftElement pointerEvents="none" style={{ color: 'var(--text-secondary)' }}>
        <Search size={16} color="currentColor" />
      </InputLeftElement>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        variant="outline"
        bg="var(--bg-surface)"
        _placeholder={{ color: 'var(--text-secondary)' }}
      />
    </InputGroup>
  );
}


