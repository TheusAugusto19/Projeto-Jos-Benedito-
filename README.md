# SenseWay — front-end

Site para encontrar locais acessíveis e confortáveis, pensado para pessoas com deficiência, sensibilidades sensoriais e seus responsáveis. Empresas cadastram seus espaços e respondem às dúvidas dos usuários.

- **Site no ar:** https://theusaugusto19.github.io/SenseWay/ (atualiza sozinho a cada push na `main`)
- **Tecnologia:** HTML, CSS e JavaScript puros, sem framework e sem etapa de build
- **Dados:** banco simulado em um único JSON, trocável por um back-end real mudando uma linha

## Como rodar no computador

1. Abra a pasta do projeto no VS Code (File → Open Folder).
2. Clique com o botão direito em `index.html` → **Open with Live Server**.

O site **precisa** de um servidor (Live Server ou o GitHub Pages). Aberto com dois cliques, o navegador bloqueia a leitura do `banco.json`.

**Login de teste:** qualquer e-mail válido e qualquer senha entram (o banco é simulado). O que você cria fica guardado só naquela aba e some ao fechar ou ao clicar em **Sair**.

## Os 12 arquivos

```
SenseWay/
├── index.html                 Página inicial
├── README.md                  Esta documentação
├── pages/                     Área do usuário
│   ├── acesso.html            Entrar | #cadastro | #nova-senha | #termos
│   ├── locais.html            Lista de locais | ?id=1#local (detalhe) | #favoritos
│   ├── avaliacoes.html        Avaliações enviadas | #nova (?local=1 já escolhe o local)
│   └── perfil.html            Meu perfil | #editar | #tutelado | #preferencias (?tutelado=1#preferencias)
├── empresa/                   Área da empresa
│   ├── acesso.html            Entrar | #cadastro
│   └── meus-locais.html       Meus locais | #cadastro (?id=1#cadastro edita) | #mensagens
├── css/style.css              Toda a aparência do site
├── js/app.js                  Todo o comportamento do site
├── data/banco.json            Banco de dados simulado
└── img/logoSenseWay.jpeg      Logo
```

### Páginas com várias telas

Cada página agrupa telas que andam juntas. Cada tela é um `<div data-modo="...">` e o `#` do endereço escolhe qual aparece; sem `#`, aparece a primeira. Exemplos:

| Endereço | Tela |
|---|---|
| `pages/acesso.html` | Entrar |
| `pages/acesso.html#cadastro` | Criar conta (com o termo de dados) |
| `pages/acesso.html#nova-senha` | Redefinir senha |
| `pages/acesso.html#termos` | Termo de dados em página inteira |
| `pages/locais.html` | Sugestões de locais, com busca e favoritos |
| `pages/locais.html?id=2#local` | Detalhe do local 2 e mensagem para a empresa |
| `pages/locais.html#favoritos` | Locais salvos |
| `pages/avaliacoes.html#nova` | Deixe seu comentário |
| `pages/perfil.html#editar` | Editar dados pessoais e foto |
| `pages/perfil.html#tutelado` | Adicionar tutelado |
| `pages/perfil.html#preferencias` | Questionário de preferências sensoriais |
| `empresa/meus-locais.html#cadastro` | Cadastrar local (prévia ao vivo, foto por arrastar e soltar) |
| `empresa/meus-locais.html#mensagens` | Caixa de mensagens com os usuários |

### `js/app.js` — as quatro partes

1. **Dados.** É a única porta de entrada das informações; as telas nunca fazem `fetch` direto. Aqui também ficam as validações, a sessão e o registro do aceite do termo.
2. **Ajudantes de tela.** Ícones, `esc()` (proteção contra código malicioso), datas, envio de formulários, botão de favorito e troca de telas pelo `#`.
3. **Cabeçalho, rodapé e segurança.** Monta o menu de cada área, o botão "?" de ajuda e a dica do logo. Também protege as páginas que exigem login, controla a expiração da sessão, mostra o termo e anima os blocos ao rolar.
4. **Telas.** O código de cada página. O HTML diz qual é em `<body data-pagina="...">` e o `app.js` roda a parte certa.

### `css/style.css`

As cores ficam no topo (`:root`): mudar a cor da marca é uma linha. Depois vêm o layout, os componentes (botões, cartões, formulários, selos), as telas, o ajuste para celular e, no fim, os movimentos (cliques suaves, saltinho do menu, balões de ajuda, entrada ao rolar) e os estilos do termo e da privacidade.

### `data/banco.json`

| Parte | O que guarda |
|---|---|
| `usuario` | Usuário logado (com o registro de aceite do termo) |
| `empresa` | Empresa logada |
| `locais` | Os locais do site |
| `favoritos` | Ids dos locais salvos |
| `avaliacoes` | Avaliações enviadas |
| `conversas` | Mensagens entre usuários e empresas |
| `questionario` | Perguntas de preferências |
| `termo` | Texto e versão do Termo de Aceite e Consentimento |

Nenhuma senha é guardada.

## Mapa de navegação

```mermaid
flowchart LR
  inicio[Início] --> entrar[Entrar]
  inicio --> cadastro[Criar conta + termo]
  entrar <--> cadastro
  entrar --> novaSenha[Nova senha] --> entrar
  cadastro --> preferencias[Preferências]
  cadastro --> tutelado[Adicionar tutelado] --> preferencias --> perfil[Meu perfil]
  entrar --> locais[Locais]
  locais --> local[Detalhe do local] --> avaliar[Deixe seu comentário] --> avaliacoes[Avaliações]
  locais --> favoritos[Favoritos] --> local
  perfil --> editar[Editar perfil] --> perfil
  perfil --> tutelado
  perfil --> avaliacoes
  empEntrar[Empresa: entrar] --> meusLocais[Meus locais]
  empCadastro[Empresa: criar conta + termo] --> cadLocal[Cadastrar local] --> meusLocais
  meusLocais --> cadLocal
  meusLocais --> mensagens[Mensagens]
```

## Termo de dados (LGPD)

O texto vem do **Termo de Aceite e Consentimento para Tratamento de Dados Pessoais** e fica em `data/banco.json` (parte `termo`), com número de versão. Um texto só alimenta todos os lugares:

- **Cadastro de usuário e de empresa:** o termo aparece numa caixa rolável antes do botão, com a caixa "Li e concordo com os termos descritos acima e autorizo o tratamento dos meus dados pessoais.", que vem **desmarcada** e é obrigatória.
- **Página inteira:** `pages/acesso.html#termos`, com link no rodapé e no cadastro.
- **Registro do aceite:** ao criar a conta, o site registra `{ termoVersao, aceitoEm }` (versão, data e hora em UTC) e envia ao back-end junto com o cadastro, como pede o termo para fins de comprovação.
- **Perfil → Privacidade e dados:** mostra quando e qual versão foi aceita, e oferece **Revogar consentimento e excluir conta**, com confirmação na própria tela (direito do titular, seção 6 do termo).

Para mudar o termo, edite `termo` no `banco.json` e **aumente a `versao`**.

**Pendências do documento original:** o termo cita "nossos canais de atendimento" mas não informa qual (e-mail ou formulário de contato). Os trechos de modelo "[Nome do Sistema/Serviço]" e "[inserir outros dados se aplicável]" foram retirados.

## Segurança

Tudo o que chega ao navegador pode ser visto e alterado pelo F12. Por isso, a proteção de verdade fica no **back-end**; o front-end protege o usuário e evita erros. O que já está no front:

| Proteção | Como funciona |
|---|---|
| Sem senha no navegador | A senha nunca é guardada nem conferida no front; só é enviada ao servidor. |
| Contra XSS | Todo texto vindo do banco vira HTML por `esc()` ou `textContent`. |
| Content-Security-Policy | Cada página só roda script do próprio site, só carrega fontes do Google Fonts e só conversa com o próprio site e com a API configurada. |
| Política de referência | `strict-origin-when-cross-origin`: endereços internos não vazam para outros sites. |
| Páginas protegidas | Área do usuário e área da empresa exigem login; sem sessão, vão para a tela de entrar. |
| Sessão com prazo | Expira após **30 min sem uso** e avisa "Sua sessão expirou por inatividade". |
| Sem redirecionamento aberto | Depois do login, só volta para páginas conhecidas do SenseWay (`destinoSeguro()`); links como `?voltar=https://site-falso` são ignorados. |
| Sair apaga tudo | **Sair** encerra a sessão e apaga os dados da aba (bom para computador compartilhado). |
| Senha forte | Mínimo de 8 caracteres, com letras e números. |
| Validação de dados | E-mail válido, campos obrigatórios e limite de tamanho em todos os campos (nome 120, e-mail 254, senha 128, textos 2000). |
| Fotos | Só JPG, PNG ou WEBP de até 5 MB. |
| Questionário | Só aceita as perguntas do banco, com resposta "sim" ou "não". |
| Locais da empresa | Uma empresa só edita os próprios locais. |

### O que o back-end precisa fazer

O front já envia e espera os dados certos; o servidor precisa garantir:

- Senhas com hash forte (bcrypt ou argon2) e HTTPS em tudo.
- Sessão em cookie `HttpOnly`, `Secure` e `SameSite=Strict`, com expiração; responder **401** quando a sessão vencer (o front já leva ao login).
- Conferir em **toda** requisição quem está logado e se pode ver ou alterar aquele dado.
- Repetir todas as validações acima (tamanho, formato, tipo e tamanho de foto).
- Limitar tentativas de login e de nova senha (contra força bruta).
- Cabeçalhos `X-Frame-Options: DENY` (ou CSP `frame-ancestors 'none'`) e `X-Content-Type-Options: nosniff`, que não funcionam por `<meta>`.
- Guardar o histórico de aceites do termo (id, versão, data e hora) e atender às solicitações do titular: acesso, correção, revogação e exclusão.

## Ligar o back-end real

No topo do `js/app.js`:

```js
const CONFIG = {
  modo: 'api',                          // era 'mock'
  urlApi: 'https://api.seudominio.com'  // endereço do back-end
};
```

Atualize também o `connect-src` da Content-Security-Policy nas páginas com o mesmo endereço.

### Rotas que o back-end deve oferecer

| Método | Rota | Uso |
|---|---|---|
| POST | `/auth/login` | Entrar (usuário) |
| POST | `/auth/logout` | Sair |
| POST | `/auth/nova-senha` | Redefinir senha |
| POST | `/usuarios` | Criar conta (com `consentimento`) |
| GET / PUT / DELETE | `/usuarios/me` | Ver, editar e excluir a própria conta |
| POST | `/usuarios/me/tutelados` | Adicionar tutelado |
| PUT | `/usuarios/me/preferencias` | Preferências do usuário |
| PUT | `/usuarios/me/tutelados/:id/preferencias` | Preferências de um tutelado |
| GET | `/usuarios/me/favoritos` e `/usuarios/me/favoritos/ids` | Favoritos |
| POST | `/usuarios/me/favoritos/:id` | Liga/desliga favorito (devolve `{ favorito }`) |
| GET | `/usuarios/me/avaliacoes` | Avaliações do usuário |
| POST | `/avaliacoes` | Enviar avaliação |
| POST | `/mensagens` | Mensagem do usuário para a empresa |
| GET | `/locais` e `/locais/:id` | Locais publicados |
| POST / PUT | `/locais` e `/locais/:id` | Criar e editar local (empresa) |
| GET | `/questionario` | Perguntas |
| GET | `/termos/atual` | Termo vigente (mesmo formato de `termo` no JSON) |
| POST | `/empresas/login` | Entrar (empresa) |
| POST | `/empresas` | Criar conta de empresa (com `consentimento`) |
| GET | `/empresas/me`, `/empresas/me/locais`, `/empresas/me/conversas` | Dados da empresa |
| POST | `/conversas/:id/mensagens` | Resposta da empresa |

As respostas devem seguir o mesmo formato das partes do `data/banco.json`.

## Imagens

Coloque as fotos dos locais em `img/locais/` (crie a pasta) com os nomes do campo `foto` de cada local no `banco.json`, por exemplo `img/locais/vila-jambolao.jpg`. Sem a foto, o site mostra uma imagem padrão.

## Versões

Cada entrega vai para a `main` em um commit com a mensagem:

```
senseWay-front-end-atualiza(versão X.Y)
```

| Versão | O que mudou |
|---|---|
| 1.0 | Código enxugado (50 → 16 arquivos), banco simulado em um JSON, cliques e transições suaves, menu com ajuda "?" |
| 1.1 | Caixa obrigatória de aceite dos termos nos cadastros de usuário e de empresa |
| 1.2 | Termo de Aceite e Consentimento (LGPD) com registro do aceite e exclusão de conta; 16 → 12 arquivos; páginas protegidas por login, sessão de 30 min, validações e documentação completa |
