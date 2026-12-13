# PROJETO: DECLÍNIO — Sobreviventes (PWA)

Aplicação web progressiva (PWA) offline-first e com sincronização em nuvem (Firebase) dedicada ao livro oficial de regras **Projeto: Declínio** (sobrevivência zumbi).

## Arquivos do Projeto
- `index.html` — Interface bio-tática em 4 abas (Ficha & Combate, Traços/Arsenal/Evolução, Exploração & Subsistemas, Campanha & Mestre).
- `style.css` — Tema escuro bio-tático com barras segmentadas de Condição/Pânico/Ações e suporte a impressão.
- `data.js` — Base oficial de dados: 5 Atributos, 47 Perícias, 25 Arquétipos, Traços (+/-), Condições, Ferimentos Severos, Arsenal/Proteções/Suprimentos, Assentamentos, Viagem Longa, Escala de Relação, 4 Estilos de Apocalipse Zumbi e Ameaças Modulares.
- `app.js` — Lógica completa da ficha, criador em 4 etapas, rolagem com RA/RB e Fluxo Reativo, calculadora de Limiares de Dano, Morrendo, Descansos, Evolução, Subsistemas e Painel do Mestre.
- `firebase.js` — Autenticação Google e Firestore isolados via `systemVersion: "projeto_declinio"`.
- `manifest.json` e `sw.js` — Suporte instalável (PWA) e cache offline.

## Como publicar no GitHub Pages
Envie todos os 8 arquivos (`index.html`, `style.css`, `data.js`, `app.js`, `firebase.js`, `manifest.json`, `sw.js`, `README.md`) para a raiz do repositório (ou pasta `/docs`) e ative o GitHub Pages.
