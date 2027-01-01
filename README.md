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
- `model.js` usa Three.js para exibir a adaptação de Antonia Polygon em `studio.bin` e `face.webp`. Consulte `NOTICE.txt` para créditos e licenças.
- `manifest.webmanifest` e `icon.png` configuram a instalação na tela inicial.
- `server.js` atende os arquivos e a API de registros. O servidor de produção depende de uma camada de autenticação confiável que define e protege o cabeçalho de identidade, com Supabase como banco principal e D1 na variável DB para importar registros anteriores. Nunca exponha o servidor de desenvolvimento à internet.
- `schema.ts` e `drizzle/` descrevem o banco. Esses arquivos são do D1. O esquema do Supabase fica em `supabase/migrations/`. O repositório não contém a base de produção.
- `test.js` simula interações e verifica isolamento e conflitos de edição. A renderização WebGL e o Safari no iPhone precisam de teste visual separado.

## Perfil e medidas

O avatar é aproximado. `studio.bin` inclui a base em pose neutra, dois morph targets, coordenadas UV, identificadores de superfície, pesos de braços e índices. `fit.js` calcula os alvos regionais por circunferência. `anchors.js` projeta vértices com teste de oclusão durante a rotação. Valores suspeitos não entram no ajuste e ficam pendentes de confirmação. Correções na mesma data preservam os valores antigos em `previousMeasures`. A malha usa peso, altura, distribuição escolhida e até sete circunferências. A cor de cada grupo indica quantos dias ele foi treinado na última semana em relação à frequência escolhida. A meta diária de proteína pode ser fixa ou calculada a partir do peso. O fator sugerido para adultos saudáveis que treinam força é uma referência ajustável ([ISSN](https://doi.org/10.1186/s12970-017-0177-8)). Os valores dos alimentos são estimativas e podem ser substituídos pelos do rótulo.

Uma instalação pode incluir um arquivo opcional `initial.bin` criptografado com AES-GCM para iniciar um perfil local. Preserve esse arquivo fora do Git ao refazer a publicação. A chave fica no fragmento do link pessoal e é removida da barra de endereço ao abrir. Não publique o link. Ele não concede acesso à conta ou ao histórico.

## Colaboração

A cópia inicial parte da versão 7d5fd90 do projeto no Sites. A configuração privada de hospedagem foi removida. O GitHub não publica alterações automaticamente. Use uma branch por melhoria e abra um pull request com testes e capturas de tela sem dados pessoais.

## Supabase

O login continua no Sites. A identidade vem do gateway autenticado. O navegador chama apenas a API do aplicativo. O servidor envia o identificador da conta à função `forma-sync`, que autentica a chamada antes de usar a chave de serviço do ambiente Supabase. Nunca encaminhe um identificador fornecido pelo navegador.

- `forma_profiles` contém configurações e número de revisão por conta. `forma_days` contém um registro por conta e data.
- As duas tabelas têm RLS ativo e acesso direto bloqueado por padrão. Não há políticas para clientes. Somente o backend com função de serviço pode executar as operações de leitura e escrita. Cada consulta filtra o proprietário. O isolamento entre contas depende da identidade validada pelo servidor.
- Na primeira leitura sem perfil remoto, `storage.js` consulta o D1. Se houver histórico, ele é copiado uma única vez mantendo a revisão. O D1 preserva o estado anterior e não recebe as novas gravações. Uma falha do Supabase retorna erro em vez de criar históricos divergentes.
- Alterações com revisão antiga são recusadas. O teste `storage.test.js` usa uma ponte simulada e dados fictícios.

### Configuração em ambiente separado

Aplique a migração em um projeto Supabase isolado. Gere um segredo aleatório de alta entropia e guarde-o no cofre de segredos do servidor como `FORMA_SYNC_TOKEN`. Na implantação da função, substitua `__BRIDGE_FINGERPRINT__` em memória pelo SHA-256 hexadecimal do texto do segredo. A função verifica o cabeçalho interno `x-forma-token` e usa autenticação própria em vez de JWT do visitante. Não publique uma versão sem essa verificação. Configure `FORMA_SYNC_URL` no servidor com a URL HTTPS da função. Nunca grave credenciais no código ou em logs.

Para testar só localmente, deixe ambas as variáveis ausentes. O servidor local simula o D1 em memória. A versão hospedada requer as duas variáveis, um gateway autenticado e o vínculo D1 configurado. Não use dados pessoais nos testes.

## Instalação no iPhone e no Mac

Abra https://forma-3d-3iyy.netlify.app/ no Chrome. No iPhone, use Compartilhar → Adicionar à Tela de Início. No Mac, use o botão Instalar no Mac ou a opção de instalar a página como app no menu do Chrome. É necessário estar online.

### Publicação pela Netlify

A versão da Netlify usa `dist/web` e a função `netlify/functions/forma.mjs`. O projeto é implantado separadamente do GitHub. Por padrão o app abre sem login e salva apenas neste navegador via localStorage. Limpar os dados do site remove esse histórico. A opção de nuvem no perfil abre um histórico separado, com autorização do site privado. O identificador de conta é obtido no servidor privado, nunca do cabeçalho de identidade de uma requisição pública.

O servidor privado usa `FORMA_DEVICE_KEY` em cofre de segredos para assinar a sessão de 30 dias vinculada ao navegador que iniciou o login. A Netlify e a função Supabase `forma-device` verificam a assinatura e a prova do dispositivo. Apenas a chave pública está no código. A entrada de sessão expira em três minutos. Sair remove o cookie local. Para uma nova instalação, ajuste as origens e a chave pública nas duas cópias de `device.js`, mantenha o segredo exclusivamente no servidor privado e configure o endereço da função no backend da Netlify. O site principal e as versões de teste têm controles de acesso diferentes.
