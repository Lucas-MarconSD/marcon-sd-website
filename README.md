# Marcon SD Website

Landing page e portfólio interativo da **Marcon SD**, empresa especializada em manutenção, montagem sob medida e otimização de computadores.

## Como o site funciona

- **Arquitetura estática com ES Modules:** construído com HTML5, CSS3 e JavaScript puro (`index.html`, `style.css`, `script.js` e `pc3d.js`), carregando Three.js via `importmap` sem necessidade de etapa de build.
- **Atmosfera e transição de cor no scroll (OKLab):** conforme o usuário navega entre as seções (`#inicio`, `#computadores`, `#servicos`, `#sobre`, `#diferenciais`, `#orcamento`), o fundo interpola no espaço perceptual **OKLab** entre `#06070f`, `#0d1838`, `#eef4ff` e `#f8fafc`, acompanhado por uma barra vertical de progresso, textura sutil de ruído, iluminação de cursor no desktop e animações de entrada (*scroll reveal*).
- **Hero técnico (`diagnostico.exe`):** apresenta a proposta de valor, prova social, terminal simulando scan de hardware (`CPU`, `GPU`, `MEM`), órbitas com parallax sutil e faixa *marquee* contínua.
- **Showcase 3D de computadores (`pc3d.js`):** palco WebGL em Three.js com três modelos 3D procedurais posicionados em anel de carrossel (**Office One**, **Creator X** e **Apex G9**), ventoinhas animadas, vista explodida (`Explodir peças 3D`), arraste para inspeção no desktop, swipe tátil no mobile, transição com *motion blur* e painel **Live Performance** com barras animadas.
- **Serviços, Sobre e Diferenciais:** grid editorial dos 6 serviços com pré-seleção automática no formulário de orçamento, seção institucional com fotografia de bancada técnica e 4 pilares de transparência e validação técnica.
- **Conversão direta para WhatsApp e links sociais:** formulário que gera mensagem personalizada e redireciona para o WhatsApp configurado em `WHATSAPP_NUMBER` no topo de `script.js`, além de botões dedicados no rodapé para GitHub e LinkedIn.

## Estrutura de arquivos

- `index.html` — Estrutura semântica da página e importação de fontes/Three.js.
- `style.css` — Design system editorial, responsividade (desktop, tablet e mobile) e animações com suporte a `prefers-reduced-motion`.
- `script.js` — Controle de scroll em OKLab, reveal no viewport, carrossel, métricas, menu mobile, formulário WhatsApp e constantes centralizadas de contato.
- `pc3d.js` — Cena Three.js, construção procedural dos 3 computadores 3D, iluminação e vista explodida.
- `logo.png` — Logotipo da marca.

## Execução local

```bash
python -m http.server 5500
```

Depois, acesse `http://localhost:5500` no navegador.
