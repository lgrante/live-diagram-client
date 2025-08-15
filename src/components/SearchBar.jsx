import React, { useEffect, useRef, useState } from 'react';
import { Box, Input, InputGroup, InputLeftElement } from '@chakra-ui/react';
import { Search } from 'lucide-react';

/**
 * SearchBar
 * Accessible suggestion search component for picking an item from a list.
 * - Keyboard nav: arrows, enter, escape
 * - Click outside closes suggestions
 *
 * Props:
 * - items: array of objects to search in
 * - onSelect: function(item) -> void
 * - searchKeys: array<string> keys to lookup on each item
 * - placeholder: string
 */
export default function SearchBar({ items, onSelect, searchKeys, placeholder }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSuggestions([]);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    const newQuery = e.target.value;
    setQuery(newQuery);
    if (newQuery) {
      const lower = newQuery.toLowerCase();
      const filtered = (items || []).filter((item) =>
        searchKeys.some((key) => item[key] && String(item[key]).toLowerCase().includes(lower))
      );
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter' && activeIndex > -1) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setSuggestions([]);
      setQuery('');
    }
  };

  const handleSelect = (item) => {
    onSelect(item);
    setQuery('');
    setSuggestions([]);
  };

  return (
    <Box position="relative" ref={searchRef}>
      <InputGroup>
        <InputLeftElement pointerEvents="none" style={{ color: 'var(--text-secondary)' }}>
          <Search size={16} color="currentColor" />
        </InputLeftElement>
        <Input value={query} onChange={handleInputChange} onKeyDown={handleKeyDown} placeholder={placeholder} variant="outline" bg="var(--bg-surface)" _placeholder={{ color: 'var(--text-secondary)' }} />
      </InputGroup>
      {suggestions.length > 0 && (
        <Box position="absolute" zIndex={10} w="100%" mt={1} bg="var(--bg-surface)" borderWidth="1px" borderColor="var(--border-subtle)" rounded="md" boxShadow="md" maxH="14rem" overflowY="auto">
          {suggestions.map((item, index) => (
            <Box
              key={item.id || `${item.from}-${item.to}-${index}`}
              px={3}
              py={2}
              cursor="pointer"
              _hover={{ bg: 'color-mix(in oklab, var(--bg-muted), white 6%)' }}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => handleSelect(item)}
              fontSize="sm"
            >
              {item.title || item.id || `De ${item.from} à ${item.to}`}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}


