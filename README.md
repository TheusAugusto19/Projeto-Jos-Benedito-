# SenseWay — front-end

Site para encontrar locais acessíveis e confortáveis, pensado para pessoas com deficiência, sensibilidades sensoriais e seus responsáveis. Empresas cadastram seus espaços e respondem às dúvidas dos usuários.

- **Site no ar:** https://theusaugusto19.github.io/SenseWay/ (atualiza sozinho a cada push na `main`)
- **Tecnologia:** HTML, CSS e JavaScript puros, sem framework e sem etapa de build
- **Como rodar:** abra a pasta no VS Code e use **Open with Live Server** no `index.html`. Aberto com dois cliques, o navegador bloqueia a leitura do `banco.json`.
- **Login de teste:** qualquer e-mail válido e qualquer senha entram (banco simulado). O que você cria fica só na aba e some ao fechar ou ao clicar em **Sair**.

Esta documentação está dividida em três partes:

1. [O que tem](#1-o-que-tem): arquivos, telas e dados
2. [Funções](#2-funções): o que o site faz, em tópicos
3. [Seguranças já aplicadas](#3-seguranças-já-aplicadas)

---

## 1. O que tem

### Arquivos (12)

```
SenseWay/
├── index.html                 Página inicial
├── README.md                  Esta documentação
├── pages/                     Área do usuário
│   ├── acesso.html            Entrar | #cadastro | #nova-senha | #termos
│   ├── locais.html            Lista de locais | ?id=1#local (detalhe) | #favoritos
│   ├── avaliacoes.html        Avaliações enviadas | #nova (?local=1 já escolhe o local)
│   └── perfil.html            Meu perfil | #editar | #tutelado | #preferencias
├── empresa/                   Área da empresa
│   ├── acesso.html            Entrar | #cadastro
│   └── meus-locais.html       Meus locais | #cadastro (?id=1#cadastro edita) | #mensagens
├── css/style.css              Toda a aparência do site
├── js/app.js                  Todo o comportamento do site
├── data/banco.json            Banco de dados simulado
└── img/logoSenseWay.jpeg      Logo
```

### Telas e endereços

Cada página agrupa telas que andam juntas. Cada tela é um `<div data-modo="...">` e o `#` do endereço escolhe qual aparece; sem `#`, aparece a primeira.

| Endereço | Tela |
|---|---|
| `index.html` | Página inicial |
| `pages/acesso.html` | Entrar |
| `pages/acesso.html#cadastro` | Criar conta (com o termo de dados) |
| `pages/acesso.html#nova-senha` | Redefinir senha (código por e-mail + nova senha) |
| `pages/acesso.html#termos` | Termo de dados em página inteira |
| `pages/locais.html` | Sugestões de locais |
| `pages/locais.html?id=2#local` | Detalhe do local 2 |
| `pages/locais.html#favoritos` | Locais salvos |
| `pages/avaliacoes.html` | Avaliações enviadas |
| `pages/avaliacoes.html#nova` | Deixe seu comentário |
| `pages/perfil.html` | Meu perfil |
| `pages/perfil.html#editar` | Editar dados pessoais e foto |
| `pages/perfil.html#tutelado` | Adicionar tutelado |
| `pages/perfil.html#preferencias` | Questionário de preferências (`?tutelado=1#preferencias` para um tutelado) |
| `empresa/acesso.html` | Entrar (empresa) |
| `empresa/acesso.html#cadastro` | Criar conta da empresa (com o termo de dados) |
| `empresa/meus-locais.html` | Meus locais |
| `empresa/meus-locais.html#cadastro` | Cadastrar local (`?id=1#cadastro` para editar) |
| `empresa/meus-locais.html#mensagens` | Caixa de mensagens |

### Mapa de navegação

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

### `js/app.js` organizado por função

Um arquivo só, com um índice no topo. Cada seção junta os dados e a tela daquela função:

| Seção | O que tem |
|---|---|
| 1. Base | Configuração (`CONFIG`), leitura do banco, chamadas à API e memória da aba |
| 2. Segurança | `esc()` contra XSS, validações, sessão e proteção das páginas |
| 3. Interface | Ícones, formatos de data, formulários, troca de telas, cabeçalho, rodapé e animações |
| 4. Termo (LGPD) | Texto do termo, aceite obrigatório e registro do consentimento |
| 5. Acesso | Entrar, criar conta, nova senha e sair |
| 6. Locais | Lista, busca, detalhe, favoritos e mensagem para a empresa |
| 7. Avaliações | Enviar e listar avaliações |
| 8. Perfil | Dados pessoais, tutelados, preferências e exclusão da conta |
| 9. Empresa | Acesso da empresa, meus locais e cadastro de local |
| 10. Mensagens | Conversas com os usuários e respostas da empresa |
| 11. Início | Monta a página e roda a tela certa |

O código de cada tela entra em `TELAS` pela seção da sua função (`Object.assign(TELAS, { ... })`), e o HTML diz qual tela é em `<body data-pagina="...">`.

### `css/style.css`

As cores ficam no topo (`:root`): mudar a cor da marca é uma linha. Depois vêm layout, componentes, telas, ajuste para celular, movimentos e os estilos do termo e da privacidade.

### `data/banco.json`

| Parte | O que guarda |
|---|---|
| `usuario` | Usuário logado, com o registro de aceite do termo |
| `empresa` | Empresa logada |
| `locais` | Os locais do site |
| `favoritos` | Ids dos locais salvos |
| `avaliacoes` | Avaliações enviadas |
| `conversas` | Mensagens entre usuários e empresas |
| `questionario` | Perguntas de preferências |
| `termo` | Texto e versão do Termo de Aceite e Consentimento |

Nenhuma senha é guardada. Fotos dos locais vão em `img/locais/` (crie a pasta) com o nome do campo `foto`; sem a foto, aparece uma imagem padrão.

---

## 2. Funções

### Usuário

- **Entrar e criar conta:** cadastro com nome, e-mail, data de nascimento, senha (com confirmação) e "você é tutor?".
- **Termo de dados:** lido numa caixa rolável no cadastro, com aceite obrigatório.
- **Nova senha com verificação por e-mail:** a pessoa informa o e-mail, recebe um código de 6 números e só então cria a nova senha. Dá para reenviar o código ou trocar o e-mail.
- **Explorar locais:** lista com busca que ignora acentos (nome, descrição, categoria e recursos).
- **Detalhe do local:** foto, descrição, categoria, cidade, recursos de acessibilidade e botão "Avaliar este local".
- **Mensagem para a empresa:** enviada a partir da página do local.
- **Favoritos:** coração em cada local, com pulso ao marcar, e lista própria com "Ver local" e "Remover".
- **Avaliações:** formulário com local, experiência, "local acessível?", "muitos ruídos?" e nota de 1 a 5 estrelas. A lista mostra as avaliações enviadas.
- **Perfil:** mostra os dados e permite editar dados e foto, com prévia.
- **Tutelados:** adicionar e responder as preferências de cada um.
- **Questionário de preferências:** sensibilidade auditiva, textura, luzes fortes e locomoção. As respostas já salvas aparecem marcadas.
- **Privacidade e dados:** mostra a versão e a data do termo aceito, com o botão "Revogar consentimento e excluir conta".
- **Sair:** encerra a sessão.

### Empresa

- **Entrar e criar conta:** com mostrar/ocultar senha e aceite obrigatório do termo.
- **Meus locais:** cartões com categoria, cidade, foto, descrição, link "ver página" e "Editar local".
- **Cadastrar e editar local:** nome, categoria, cidade, descrição, recursos de acessibilidade e foto (escolher ou arrastar e soltar), com **prévia ao vivo** do cartão.
- **Aviso de publicação:** aparece "Local publicado" depois de salvar.
- **Mensagens:** lista de conversas com busca por nome e filtro por local, e chat para responder. A última mensagem aparece no painel.
- **Sair:** no cabeçalho, encerra a sessão.

### Interface (todas as telas)

- Cabeçalho e rodapé montados uma vez pelo `app.js`, com o item do menu da tela atual destacado.
- Botão **"?"** que explica cada item do menu, e dica "Voltar para a página inicial" no logo.
- Botões com clique suave, menu com "saltinho" e blocos que entram deslizando ao rolar (desligado para quem pede menos movimento no sistema).
- Mensagens de erro e de sucesso dentro do próprio formulário.
- "Voltar" que retorna à página anterior do site.
- Layout adaptado para celular.

### Termo de dados (LGPD)

- O texto do **Termo de Aceite e Consentimento para Tratamento de Dados Pessoais** fica em `banco.json` (parte `termo`) com número de versão, e alimenta todos os lugares onde aparece.
- Aparece numa caixa rolável antes do botão de cadastro (usuário e empresa) e em página inteira em `pages/acesso.html#termos`, com link no rodapé.
- A caixa "Li e concordo com os termos descritos acima e autorizo o tratamento dos meus dados pessoais." vem **desmarcada** e é obrigatória.
- Ao criar a conta, o aceite é registrado como `{ termoVersao, aceitoEm }` (versão, data e hora em UTC) e enviado junto com o cadastro.
- Para mudar o termo, edite `termo` no `banco.json` e **aumente a `versao`**.
- **Pendente no documento original:** o termo cita "nossos canais de atendimento" sem informar qual.

### Funções principais do `app.js`

**Dados**

- **Busca:**
  - `listarLocais()` e `buscarLocal(id)`
  - `buscarUsuario()` e `buscarEmpresa()`
  - `listarAvaliacoes()`, `listarConversas()`, `listarPerguntas()` e `buscarTermo()`
- **Contas:** `login()`, `cadastrarUsuario()`, `pedirCodigoSenha()`, `redefinirSenha()`, `sair()` e `excluirConta()`
- **Usuário:** `atualizarUsuario()`, `adicionarTutelado()`, `salvarQuestionario()`, `alternarFavorito()`, `enviarAvaliacao()` e `enviarMensagem()`
- **Empresa:** `loginEmpresa()`, `cadastrarEmpresa()`, `listarLocaisDaEmpresa()`, `salvarLocal()` e `responderConversa()`

**Validação e sessão**

- **Validação:** `validarEmail()`, `validarSenha()`, `validarImagem()` e `exigir()` (campo obrigatório com limite de tamanho)
- **Sessão:** `iniciarSessao()`, `sessaoValida()`, `renovarSessao()`, `irParaLogin()` e `destinoSeguro()`
- **Termo:** `registroDeAceite()` e `guardarConsentimento()`

**Tela**

- **Ajudantes:** `esc()`, `aoEnviar()`, `mostrarMensagem()`, `alternarModos()`, `botaoFavorito()` e `ligarFavoritos()`
- **Estrutura e proteção:** `montarLayout()`, `protegerPagina()`, `vigiarSessao()` e `mostrarTermo()`

---

## 3. Seguranças já aplicadas

Tudo o que chega ao navegador pode ser visto e alterado pelo F12. As proteções abaixo protegem o usuário e evitam erros; a proteção definitiva vem do back-end (lista no fim).

| Proteção | Como funciona |
|---|---|
| Sem senha no navegador | A senha nunca é guardada nem conferida no front; só é enviada ao servidor. |
| Contra XSS | Todo texto vindo do banco vira HTML por `esc()` ou `textContent`, então texto malicioso não vira código. |
| Content-Security-Policy | Cada página só roda script do próprio site, só carrega fontes do Google Fonts e só conversa com o próprio site e com a API configurada. |
| Política de referência | `strict-origin-when-cross-origin`: endereços internos não vazam para outros sites. |
| Páginas protegidas | Área do usuário e área da empresa exigem login; sem sessão, vão para a tela de entrar e depois voltam para onde estavam. |
| Sessão com prazo | Expira após **30 min sem uso** e avisa "Sua sessão expirou por inatividade". |
| Sem redirecionamento aberto | Depois do login, só volta para páginas do próprio SenseWay (`destinoSeguro()`); `?voltar=https://site-falso` é ignorado. |
| Sair apaga tudo | **Sair** encerra a sessão e apaga os dados da aba (bom para computador compartilhado). |
| Senha forte | Mínimo de 8 caracteres, com letras e números. |
| Verificação por e-mail na troca de senha | Código de 6 números gerado com `crypto.getRandomValues`, válido por **10 min**, de uso único, com no máximo **5 tentativas** e reenvio a cada **60 s**. O modo de teste guarda só o resumo SHA-256 do código e, como não envia e-mail, mostra o código na tela. |
| Validação de dados | E-mail válido, campos obrigatórios e limite de tamanho (nome 120, e-mail 254, senha 128, textos 2000). |
| Fotos | Só JPG, PNG ou WEBP de até 5 MB. |
| Questionário | Só aceita as perguntas do banco, com resposta "sim" ou "não". |
| Locais da empresa | Uma empresa só edita os próprios locais. |
| Consentimento (LGPD) | Aceite obrigatório e desmarcado por padrão, registro de versão, data e hora, e exclusão de conta pelo próprio titular. |
| Sessão no servidor | No modo API, a sessão vai em cookie (`credentials: 'include'`) e uma resposta **401** leva de volta ao login. |

### Ainda depende do back-end

- Senhas com hash forte (bcrypt ou argon2) e HTTPS em tudo.
- Sessão em cookie `HttpOnly`, `Secure` e `SameSite=Strict`, com expiração.
- Conferir em **toda** requisição quem está logado e se pode ver ou alterar aquele dado.
- Repetir as validações do front (tamanho, formato, tipo e tamanho de foto).
- Limitar tentativas de login e de nova senha (contra força bruta).
- Enviar de fato o código por e-mail, guardar só o hash dele e aplicar as mesmas regras de validade, tentativas e reenvio.
- Cabeçalhos `X-Frame-Options: DENY` (ou CSP `frame-ancestors 'none'`) e `X-Content-Type-Options: nosniff`, que não funcionam por `<meta>`.
- Guardar o histórico de aceites do termo e atender às solicitações do titular: acesso, correção, revogação e exclusão.

---

## Anexo: ligar o back-end real

No topo do `js/app.js`, troque `modo: 'mock'` por `modo: 'api'` e coloque o endereço em `urlApi`. Atualize também o `connect-src` da Content-Security-Policy nas páginas com o mesmo endereço. As respostas devem seguir o formato das partes do `data/banco.json`.

| Método | Rota | Uso |
|---|---|---|
| POST | `/auth/login` | Entrar (usuário) |
| POST | `/auth/logout` | Sair |
| POST | `/auth/nova-senha/codigo` | Enviar o código de verificação por e-mail (responder igual exista ou não a conta) |
| POST | `/auth/nova-senha` | Redefinir senha (`email`, `codigo`, `novaSenha`) |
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
| GET | `/termos/atual` | Termo vigente |
| POST | `/empresas/login` | Entrar (empresa) |
| POST | `/empresas` | Criar conta de empresa (com `consentimento`) |
| GET | `/empresas/me`, `/empresas/me/locais`, `/empresas/me/conversas` | Dados da empresa |
| POST | `/conversas/:id/mensagens` | Resposta da empresa |

## Versões

Cada entrega vai para a `main` em um commit com a mensagem `senseWay-front-end-atualiza(versão X.Y)`.

| Versão | O que mudou |
|---|---|
| 1.0 | Código enxugado (50 → 16 arquivos), banco simulado em um JSON, cliques e transições suaves, menu com ajuda "?" |
| 1.1 | Caixa obrigatória de aceite dos termos nos cadastros de usuário e de empresa |
| 1.2 | Termo de Aceite e Consentimento (LGPD) com registro do aceite e exclusão de conta; 16 → 12 arquivos; páginas protegidas por login, sessão de 30 min, validações e documentação completa |
| 1.3 | Limpeza: logo 77% mais leve e regras de CSS duplicadas unificadas; documentação dividida em o que tem, funções e seguranças aplicadas; `app.js` organizado por função |
| 1.4 | Botão "Área da empresa" retirado do menu do usuário (a empresa entra pelo rodapé ou pelo link na tela de login) |
| 1.5 | Troca de senha com verificação por código enviado por e-mail; pergunta repetida sobre sons altos retirada do questionário; texto das perguntas dentro do quadro no celular |
