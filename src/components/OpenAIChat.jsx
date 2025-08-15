import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, FormControl, FormLabel, Input, Select, Textarea } from '@chakra-ui/react';
import yamlLib from 'js-yaml';

const DEFAULT_MODEL = 'gpt-4o-mini';

const SYSTEM_PROMPT = `Tu es un assistant qui produit exclusivement du YAML valide, sans texte d'explication, sans balises de code.

Le YAML décrit un diagramme avec 2 clés à la racine:
- elements: liste d'objets (noeuds) avec les champs possibles:
  - id: identifiant unique (string, obligatoire)
  - title: titre affiché dans le noeud (string)
  - subtitle: sous-titre (string)
  - group: nom de groupe (string). Peut être vide ou omis pour être hors-groupe
  - type: string parmi default | api | system | database | person | tableau (définit le style/couleur)
  - width: largeur du noeud (number, optionnel)
  - height: hauteur du noeud (number, optionnel)
  - content_list: liste de sections facultative, chaque section:
      - label: titre de section (string)
      - values: liste d'items, chaque item:
          - label: texte (string)
          - subtitle: petit texte sous le label (string, optionnel)
          - url: URL à ouvrir au clic (string, optionnel)
          - modal: { on: 'hover'|'click', title: string, description: string } (optionnel)
- relations: liste d'objets (arêtes) avec champs:
  - from: id source (string, obligatoire)
  - to: id destination (string, obligatoire)
  - title: texte affiché au milieu (string, optionnel)
  - style: default | dashed | dotted (optionnel)
  - color: couleur CSS du trait (optionnel)

Contraintes:
- Retourne uniquement le YAML, sans aucun autre texte, et sans encadrement \`\`\`.
- Si tu ajoutes des nouveaux éléments, assure-toi que leurs ids sont uniques et que les relations pointent vers des ids existants.
`;

function extractYamlOnly(text) {
  if (!text) return '';
  const fence = text.match(/```(?:yaml)?\s*([\s\S]*?)```/i);
  if (fence) return fence[1].trim();
  return text.trim();
}

export default function OpenAIChat({ onApplyYaml }) {
  const envKey = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_OPENAI_API_KEY)
    || (typeof process !== 'undefined' && process.env && process.env.REACT_APP_OPENAI_API_KEY);

  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('openai_api_key') || envKey || '';
  });
  const [model, setModel] = useState(() => localStorage.getItem('openai_model') || DEFAULT_MODEL);
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    localStorage.setItem('openai_api_key', apiKey || '');
  }, [apiKey]);
  useEffect(() => {
    localStorage.setItem('openai_model', model || DEFAULT_MODEL);
  }, [model]);

  const canSend = useMemo(() => !!apiKey && !!prompt && !isLoading, [apiKey, prompt, isLoading]);

  const sendToOpenAI = useCallback(async () => {
    if (!canSend) return;
    setIsLoading(true);
    setError('');
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: prompt },
          ],
          temperature: 0.2,
        }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(`API OpenAI: ${res.status} ${t}`);
      }
      const json = await res.json();
      const raw = (json && json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content) || '';
      const yamlText = extractYamlOnly(raw);
      const parsed = yamlLib.load(yamlText);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.elements) || !Array.isArray(parsed.relations)) {
        throw new Error('La réponse ne contient pas un YAML valide avec les clés elements et relations');
      }
      onApplyYaml(parsed, yamlText);
      setPrompt('');
    } catch (e) {
      setError(e.message || 'Erreur OpenAI');
    } finally {
      setIsLoading(false);
    }
  }, [apiKey, model, prompt, onApplyYaml, canSend]);

  return (
    <Box className="space-y-3">
      <FormControl>
        <FormLabel>Tes instructions (prompt)</FormLabel>
        <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Décris le diagramme à générer en YAML…" rows={4} />
      </FormControl>

      <div className="grid grid-cols-3 gap-4">
        <FormControl className="col-span-2">
          <FormLabel>Clé API OpenAI</FormLabel>
          <Input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-..." />
          <div className="mt-2">
            <Button
              size="sm"
              variant="outline"
              color="var(--text-primary)"
              borderColor="var(--border-subtle)"
              _hover={{ bg: 'color-mix(in oklab, var(--bg-muted), white 6%)' }}
              onClick={() => window.open('https://platform.openai.com/api-keys', '_blank', 'noopener')}
            >
              Créer une clé OpenAI
            </Button>
          </div>
        </FormControl>
        <FormControl>
          <FormLabel>Modèle</FormLabel>
          <Select value={model} onChange={(e) => setModel(e.target.value)}>
            <option value="gpt-4o-mini">gpt-4o-mini</option>
            <option value="gpt-4o">gpt-4o</option>
            <option value="gpt-4.1-mini">gpt-4.1-mini</option>
            <option value="gpt-4.1">gpt-4.1</option>
          </Select>
        </FormControl>
      </div>

      {error && <Box fontSize="sm" color="var(--danger-500)">{error}</Box>}

      <div className="sticky bottom-0 bg-gray-50 p-2 mt-2 border-t flex items-center justify-end">
        <Button onClick={sendToOpenAI} isDisabled={!canSend} isLoading={isLoading} colorScheme="purple">Générer diagrame</Button>
      </div>
    </Box>
  );
}


