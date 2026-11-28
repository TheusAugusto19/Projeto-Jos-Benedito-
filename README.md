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

### Arquivos (14)

```
SenseWay/
├── index.html                 Página inicial (landing page)
├── README.md                  Esta documentação
├── pages/                     Área do usuário
│   ├── acesso.html            Entrar | #cadastro | #nova-senha | #termos
│   ├── locais.html            Lista de locais | ?id=1#local (detalhe) | #favoritos
│   ├── avaliacoes.html        Avaliações enviadas | #nova (?local=1 já escolhe o local)
│   └── perfil.html            Meu perfil | #editar | #tutelado | #preferencias
├── empresa/                   Área da empresa
│   ├── acesso.html            Entrar | #cadastro
│   └── meus-locais.html       Meus locais | #cadastro (?id=1#cadastro edita) | #mensagens
├── css/style.css              Aparência do site (menos a página inicial)
├── css/landing.css            Aparência da página inicial
├── js/app.js                  Todo o comportamento do site, inclusive modo escuro e página inicial
├── data/banco.json            Banco de dados simulado
├── img/logoSenseWay.jpeg      Logo
└── fonts/inter.woff2          Fonte Inter (hospedada no próprio site)
```

### Telas e endereços

Cada página agrupa telas que andam juntas. Cada tela é um `<div data-modo="...">` e o `#` do endereço escolhe qual aparece; sem `#`, aparece a primeira.

| Endereço | Tela |
|---|---|
| `index.html` | Página inicial (landing page): sobre nós, como funciona, para usuários, para empresas, acessibilidade e LGPD. O topo chega em sequência ao abrir e os tópicos entram suaves ao rolar |
| `pages/acesso.html` | Entrar |
| `pages/acesso.html#cadastro` | Criar conta (com o termo de dados) |
| `pages/acesso.html#nova-senha` | Redefinir senha (código por e-mail + nova senha) |
| `pages/acesso.html#termos` | Termo de dados em página inteira |
| `pages/locais.html` | Sugestões de locais, ordenadas pelo questionário da pessoa |
| `pages/locais.html?id=2#local` | Detalhe do local 2 |
| `pages/locais.html#favoritos` | Locais salvos |
| `pages/locais.html#mensagens` | Minhas mensagens: todas as conversas do usuário com as empresas |
| `pages/avaliacoes.html` | Avaliações enviadas |
| `pages/avaliacoes.html#nova` | Deixe seu comentário |
| `pages/perfil.html` | Meu perfil |
| `pages/perfil.html#editar` | Editar dados pessoais e foto |
| `pages/perfil.html#tutelado` | Adicionar tutelado |
| `pages/perfil.html#preferencias` | Questionário do usuário (`?tutelado=1#preferencias` para um tutelado) |
| `empresa/acesso.html` | Entrar (empresa) |
| `empresa/acesso.html#cadastro` | Criar conta da empresa (com o termo de dados) |
| `empresa/meus-locais.html` | Meus locais |
| `empresa/meus-locais.html#cadastro` | Cadastrar local (`?id=1#cadastro` para editar) |
| `empresa/meus-locais.html#questionario` | Questionário da empresa |
| `empresa/meus-locais.html#mensagens` | Caixa de mensagens |

### Mapa de navegação

```mermaid
flowchart LR
  inicio[Página inicial / landing] --> entrar[Entrar]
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
  empCadastro[Empresa: criar conta + termo] --> questEmpresa[Questionário da empresa] --> meusLocais
  meusLocais --> questEmpresa
  meusLocais --> cadLocal
  meusLocais --> mensagens[Mensagens]
```

### `js/app.js` organizado por função

Um arquivo só para o site inteiro (todas as páginas carregam só ele), com um índice no topo. Cada seção junta os dados e a tela daquela função:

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
| 11. Tema | Modo escuro em todo o site, lembrado no navegador |
| 12. Início | Aplica o tema, monta a página e roda a tela certa (na página inicial, só o tema) |

O código de cada tela entra em `TELAS` pela seção da sua função (`Object.assign(TELAS, { ... })`), e o HTML diz qual tela é em `<body data-pagina="...">`.

### `css/style.css`

As cores ficam no topo (`:root`): mudar a cor da marca é uma linha. Depois vêm layout, componentes, telas, ajuste para celular, movimentos e os estilos do termo e da privacidade.

### `data/banco.json`

| Parte | O que guarda |
|---|---|
| `usuario` | Usuário logado, com o registro de aceite do termo |
| `empresa` | Empresa logada |
| `locais` | Os locais do site; `recursos` usa as mesmas opções de "Quais adaptações o local oferece?" do questionário da empresa, mais "Iluminação suave" |
| `favoritos` | Ids dos locais salvos |
| `avaliacoes` | Avaliações enviadas |
| `conversas` | Mensagens entre usuários e empresas |
| `questionario` | Perguntas do questionário do usuário (`usuario`) e da empresa (`empresa`), cada uma do tipo `texto`, `unica` ou `multipla`; `"outra": true` acrescenta o campo "Outra:" e `"seSim"` abre uma caixa para escrever quando a resposta é "Sim" |
| `termo` | Texto e versão do Termo de Aceite e Consentimento |

Nenhuma senha é guardada. Fotos dos locais vão em `img/locais/` (crie a pasta) com o nome do campo `foto`; sem a foto, aparece uma imagem padrão.

---

## 2. Funções

### Página inicial (landing page)

- **Topo:** apresentação do SenseWay, com os botões "Explorar locais" e "Conheça nossa missão" e o cartão "Seu local pode fazer parte", que leva ao cadastro de empresa.
- **Como funciona:** três cartões (encontre seu próximo lugar, compartilhe sua experiência, personalize suas sugestões).
- **Sobre nós:** por que o SenseWay existe, com números de TEA e de pessoas com deficiência no Brasil.
- **Para usuários e para empresas:** o que cada público encontra no site, com botões de criar conta e de cadastrar estabelecimento.
- **Acessibilidade e LGPD:** baixa carga sensorial, Libras, interação simplificada e privacidade.
- **Menu do topo** com atalhos para cada seção, botão "Acessar plataforma" e botão de **modo escuro** (vale para o site inteiro).
- **Movimento:** o topo chega em sequência ao abrir, os tópicos entram em cascata ao rolar e os cartões sobem de leve no mouse; tudo fica parado para quem pede menos movimento no sistema.
- Arquivos: `index.html` e `css/landing.css`. As animações são só CSS (ligadas à rolagem); o `js/app.js` cuida apenas do modo escuro.

### Usuário

- **Entrar e criar conta:** cadastro com nome, e-mail, data de nascimento, senha (com confirmação) e "você é tutor?".
- **Termo de dados:** lido numa caixa rolável no cadastro, com aceite obrigatório.
- **Nova senha com verificação por e-mail:** a pessoa informa o e-mail, recebe um código de 6 números e só então cria a nova senha. Dá para reenviar o código ou trocar o e-mail.
- **Explorar locais:** lista com busca que ignora acentos (nome, descrição, categoria e recursos).
- **Sugestões pelo questionário:** cruza o questionário (anamnese) da pessoa, ou de um tutelado escolhido na lista, com os recursos de cada local e ordena do mais compatível para o menos. Cada cartão mostra a porcentagem, o que o local atende e o que falta. As regras ficam em `NECESSIDADES` no `app.js`:
  - Dificuldade de locomoção: rampas de acesso (peso 3), elevador e banheiro adaptado (peso 2).
  - Usa recursos de acessibilidade: piso tátil, sinalização inclusiva e cardápio acessível (peso 1).
  - Diagnóstico formal: espaço sensorial (peso 2) e ambiente silencioso (peso 1).
  - Desconforto com música alta: ambiente silencioso (peso 3); com iluminação forte: iluminação suave (peso 3); com movimentação de pessoas: espaço sensorial (peso 2) e ambiente silencioso (peso 1).
  - Tipo de local que mais frequenta, pela categoria do local: soma 2; ambiente que costuma evitar, quando cita o tipo do local: tira 2.
  - Filas, cheiros fortes e "Outra" ainda não têm recurso correspondente.
- **Detalhe do local:** foto, descrição, categoria, cidade, recursos de acessibilidade e botão "Avaliar este local".
- **Mensagem para a empresa:** enviada a partir da página do local. A conversa e as respostas da empresa aparecem na mesma página, e a mensagem chega na caixa de mensagens da empresa.
- **Favoritos:** coração em cada local, com pulso ao marcar, e lista própria com "Ver local" e "Remover".
- **Avaliações:** formulário com local, experiência, "local acessível?", "muitos ruídos?" e nota de 1 a 5 estrelas. A lista mostra as avaliações enviadas.
- **Perfil:** mostra os dados e permite editar dados e foto (reduzida para 256 px), com prévia. Mostra se o questionário já foi respondido.
- **Tutelados:** adicionar e responder as preferências de cada um.
- **Questionário:** nome, diagnóstico formal, faixa etária, se sai acompanhada, locomoção, recursos de acessibilidade, ambientes que evita, locais que frequenta e fatores de desconforto. Uma pergunta por vez, com barra de progresso, botões "Anterior" e "Próximo", e cada resposta conferida antes de avançar. Vale para o usuário e para cada tutelado, e as respostas já salvas aparecem marcadas.
- **Privacidade e dados:** mostra a versão e a data do termo aceito, com o botão "Revogar consentimento e excluir conta".
- **Sair:** encerra a sessão.

### Empresa

- **Entrar e criar conta:** com mostrar/ocultar senha e aceite obrigatório do termo.
- **Meus locais:** cartões com categoria, cidade, foto, descrição, link "ver página" e "Editar local".
- **Cadastrar e editar local:** nome, categoria, cidade, descrição, recursos de acessibilidade (as mesmas opções do questionário da empresa, já marcadas com as respostas dela num local novo) e foto (escolher ou arrastar e soltar), com **prévia ao vivo** do cartão.
- **Aviso de publicação:** aparece "Local publicado" depois de salvar.
- **Questionário da empresa:** aparece logo depois do cadastro e fica no menu, no mesmo formato de uma pergunta por vez. Pergunta segmento, funcionários, cidade, redes sociais, adaptações de acessibilidade, experiência com clientes neurodivergentes ou com deficiência, treinamento da equipe e feedbacks recebidos (se "Sim", abre uma caixa para escrever os principais comentários ou sugestões).
- **Mensagens:** lista de conversas com busca por nome e filtro por local, e chat para responder. A última mensagem aparece no painel.
- **Sair:** no cabeçalho, encerra a sessão.

### Interface (todas as telas)

- Cabeçalho e rodapé montados uma vez pelo `app.js`, com o item do menu da tela atual destacado.
- **Menu do usuário:** Explorar locais, Favoritos, Avaliações, Mensagens, Meu perfil, modo escuro e Sair. **Menu da empresa:** Meus locais, Cadastrar local, Questionário, Mensagens, modo escuro e Sair.
- **No celular e no tablet** (até 960 px), o menu vira o botão **"Menu"**, que abre um painel (popover do HTML) e fecha ao escolher uma tela, ao clicar fora ou com Esc.
- **Rodapé:** Termo de dados (LGPD) e "Sou empresa", que leva à área da empresa.
- Botão **"?"** que explica cada item do menu, e dica "Voltar para a página inicial" no logo.
- Botões com clique suave, menu com "saltinho" e blocos que entram deslizando ao abrir cada tela (desligado para quem pede menos movimento no sistema).
- Mensagens de erro e de sucesso dentro do próprio formulário.
- "Voltar" que retorna à página anterior do site.
- Layout adaptado para celular.
- **Modo escuro:** botão com ícone de lua (ativa o escuro) ou de sol (volta ao claro) no cabeçalho de todas as páginas, inclusive na página inicial. A escolha fica salva no navegador e vale para o site inteiro, até em outras abas.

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
- **Sessão:** `iniciarSessao()`, `irParaLogin()` e `destinoSeguro()`
- **Termo:** `registroDeAceite()`

**Tela**

- **Ajudantes:** `esc()`, `aoEnviar()`, `mostrarMensagem()`, `alternarModos()`, `botaoFavorito()` e `ligarFavoritos()`
- **Estrutura e proteção:** `montarLayout()`, `protegerPagina()` e `mostrarTermo()`

---

## 3. Seguranças já aplicadas

Tudo o que chega ao navegador pode ser visto e alterado pelo F12. As proteções abaixo protegem o usuário e evitam erros; a proteção definitiva vem do back-end (lista no fim).

| Proteção | Como funciona |
|---|---|
| Sem senha no navegador | A senha nunca é guardada nem conferida no front; só é enviada ao servidor. |
| Contra XSS | Todo texto vindo do banco vira HTML por `esc()` ou `textContent`, então texto malicioso não vira código. |
| Content-Security-Policy | Cada página só roda script do próprio site, só carrega fontes do próprio site e só conversa com o próprio site e com a API configurada. |
| Política de referência | `strict-origin-when-cross-origin`: endereços internos não vazam para outros sites. |
| Páginas protegidas | Área do usuário e área da empresa exigem login; sem sessão, vão para a tela de entrar e depois voltam para onde estavam. |
| Sem redirecionamento aberto | Depois do login, só volta para páginas do próprio SenseWay (`destinoSeguro()`); `?voltar=https://site-falso` é ignorado. |
| Sair apaga tudo | **Sair** encerra a sessão e apaga os dados da aba (bom para computador compartilhado). |
| Senha forte | Mínimo de 8 caracteres, com letras e números. |
| Verificação por e-mail na troca de senha | A nova senha só é aceita com o código de 6 números enviado por e-mail (gerado e conferido pelo back-end). O modo de teste não envia e-mail e aceita qualquer código de 6 números. |
| Validação de dados | E-mail válido, campos obrigatórios e limite de tamanho (nome 120, e-mail 254, senha 128, textos 2000). |
| Fotos | Só JPG, PNG ou WEBP de até 5 MB. |
| Questionários | Só aceitam as perguntas e as opções do banco; respostas escritas com limite de tamanho. |
| Locais da empresa | Uma empresa só edita os próprios locais. |
| Consentimento (LGPD) | Aceite obrigatório e desmarcado por padrão, registro de versão, data e hora, e exclusão de conta pelo próprio titular. |
| Sessão no servidor | No modo API, a sessão vai em cookie (`credentials: 'include'`) e uma resposta **401** leva de volta ao login. |

---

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
| 1.6 | Fonte Inter hospedada no próprio site (sem Google Fonts); registro duplicado do aceite do termo retirado; README sem a lista de pendências do back-end e sem as rotas da API; modo de teste simplificado (sessão sem prazo no navegador, código de nova senha sem simulação de hash e tentativas, entrada dos blocos só com CSS) |
| 1.7 | Questionários do formulário de levantamento de requisitos: o do usuário (e tutelados) substitui o antigo, e a empresa ganha o seu, logo após o cadastro e no menu; uma pergunta por vez, com barra de progresso e botão "Próximo" |
| 1.8 | "Existem dificuldades de locomoção?" e "A pessoa utiliza recursos de acessibilidade?" passam a ser Sim ou Não; na empresa, quem responde "Sim" ao feedback de acessibilidade escreve os principais comentários ou sugestões |
| 1.9 | Nova página inicial (landing page) com sobre nós, como funciona, públicos, acessibilidade e LGPD, e modo escuro; botões levam às telas do site |
| 1.9.1 | Modo escuro em todo o site: ligado na página inicial ou no cabeçalho de qualquer tela, fica salvo no navegador e vale para todas as páginas |
| 1.9.2 | Página inicial mais suave: o topo chega em sequência ao abrir, os tópicos e as listas entram em cascata ao rolar e os cartões sobem de leve no mouse (tudo desligado para quem pede menos movimento) |
| 1.9.3 | Sugestões de locais pelo questionário: cruza a anamnese do usuário ou do tutelado com os recursos dos locais e ordena pela compatibilidade; recursos do local seguem o questionário da empresa e já vêm marcados com as respostas dela |
| 1.9.4 | JavaScript num arquivo só: o modo escuro e as animações da página inicial entram no `app.js` (16 → 14 arquivos) |
| 1.9.5 | Menos JavaScript: animações da página inicial só com CSS, caixa "Caso sim" aberta pelo CSS, confirmação de exclusão de conta com popover do HTML e limites de tamanho dos campos direto no HTML |
| 1.9.6 | Revisão de uso: mensagens do usuário chegam à empresa e a resposta aparece na página do local; empresa vê só as conversas dos próprios locais; foto do perfil passa a ser salva; prévia de foto do local não quebra mais; data de nascimento no futuro é recusada; empresa que troca a senha volta para o login da empresa; perfil mostra se o questionário foi respondido |
| 1.9.7 | Navegação: menu do usuário com Avaliações, Mensagens e Sair; tela "Minhas mensagens"; rodapé só com termo e "Sou empresa"; "Voltar" de Meus locais leva à página inicial; menu de celular com botão "Menu" |
| 1.9.8 | Botão de tema com ícone de sol e lua no site inteiro, no lugar do texto "Modo claro / Modo escuro" |
