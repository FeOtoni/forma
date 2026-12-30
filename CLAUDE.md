# Guia para trabalhar no Forma

Leia o README.md. Use português brasileiro na interface. Preserve o tema escuro e o acesso por toque, teclado e mouse. Verifique as alterações com npm test.

## Prioridades de revisão

1. Testar no Safari do iPhone e no computador. Conferir rotação do modelo, seleção de regiões, legibilidade das etiquetas e uso dos formulários com teclado virtual.
2. Melhorar o primeiro acesso e a distinção entre demonstração, sincronização e erro de rede. Garantir que a demonstração não seja gravada junto com dados reais.
3. Avaliar uma importação voluntária dos dados do Zepp com arquivos fictícios, prévia, deduplicação e confirmação. A versão atual não possui integração automática.

## Cuidados

- Trabalhe em uma branch. No pull request, descreva mudanças, testes e limitações.
- Use apenas dados sintéticos. Não solicite acesso ao banco real, tokens ou exportações pessoais de saúde. Não publique a aplicação.
- Preserve o isolamento por conta, a verificação de revisão, as migrações existentes e o tratamento de conflitos.
- Mantenha metas de proteína configuráveis pelo usuário. Não deduza uma prescrição do relógio.
