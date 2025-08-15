import React from 'react';
import { Box, Flex, Heading, IconButton } from '@chakra-ui/react';
import { Trash2 } from 'lucide-react';

/**
 * ListItem
 * Clickable list card used for elements and relations.
 * Props: { item, onEdit(item), onDelete(item) }
 */
export default function ListItem({ item, onEdit, onDelete }) {
  return (
    <Box onClick={() => onEdit(item)} className="list-item" borderWidth="1px" borderColor="var(--border-subtle)" rounded="md" _hover={{ borderColor: 'var(--accent)', bg: 'color-mix(in oklab, var(--bg-surface), var(--accent) 12%)' }} px={4} py={3}>
      <Flex align="center" justify="space-between" gap={2}>
        <Box>
          <Heading as="h4" size="sm">{item.title || item.id || `De ${item.from} à ${item.to}`}</Heading>
          <Box fontSize="xs" color="var(--text-secondary)">{item.subtitle || item.group || item.id}</Box>
        </Box>
        <Flex gap={1}>
          <IconButton aria-label="Supprimer" size="sm" variant="ghost" colorScheme="red" icon={<Trash2 size={20} />} onClick={(e) => { e.stopPropagation(); onDelete(item); }} />
        </Flex>
      </Flex>
    </Box>
  );
}


