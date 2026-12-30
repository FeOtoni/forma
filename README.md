# Forma 3D

Aplicativo web em português para acompanhar medidas corporais, treinos por região, peso, proteína e dados do Amazfit. O mapa 3D é ilustrativo. Os exemplos são fictícios. O registro dos dados do Zepp é manual.

## Desenvolvimento local

Use Node.js 24 e npm. Na raiz do projeto, execute

```sh
npm ci
npm test
npm run dev
```

Abra http://127.0.0.1:4173. Após uma alteração, execute `npm run build` e recarregue a página. O servidor local usa uma identidade de teste e SQLite em memória. Reiniciar o servidor limpa os registros. Use apenas exemplos fictícios.

## Estrutura

- `index.html`, `style.css` e `app.js` formam a interface e os fluxos de registro.
- `model.js` usa Three.js para exibir `figure.bin`. Consulte `NOTICE.txt` para créditos e licenças.
- `manifest.webmanifest` e `icon.png` configuram a instalação na tela inicial.
- `server.js` atende os arquivos e a API de registros. O servidor de produção depende de uma camada de autenticação confiável que define e protege o cabeçalho de identidade, com banco D1 na variável DB. Nunca exponha o servidor de desenvolvimento à internet.
- `schema.ts` e `drizzle/` descrevem o banco. O repositório não contém a base de produção.
- `test.js` simula interações e verifica isolamento e conflitos de edição. A renderização WebGL e o Safari no iPhone precisam de teste visual separado.

## Colaboração

A cópia inicial parte da versão 7d5fd90 do projeto no Sites. A configuração privada de hospedagem foi removida. O GitHub não publica alterações automaticamente. Use uma branch por melhoria e abra um pull request com testes e capturas de tela sem dados pessoais.
