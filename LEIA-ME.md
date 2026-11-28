# Numit Profit Calculator · plataforma web

É a versão online da calculadora, para quem não quer abrir planilha. Funciona como uma página única, no computador e no celular, com a identidade dos Scripts da Secretária que Converte.

## Como funciona

- **Quatro telas:** Painel, Minha clínica, Procedimentos e Simular. Simular tem quatro perguntas: Quanto cobrar? Posso dar desconto? PIX ou parcelado? A campanha vale?
- **Os dados ficam só no navegador da médica** (localStorage). A Numit não recebe nem guarda nenhum dado financeiro das clínicas. Para levar os dados a outro computador, ela usa "Salvar cópia dos meus dados" e depois "Abrir uma cópia salva".
- **Dados de exemplo:** um clique carrega a mesma clínica fictícia da planilha demonstrativa. Uma faixa avisa que os dados são de exemplo.
- **Mesmas fórmulas da planilha:** o motor (`motor.js`) reproduz o caso do briefing e os números da versão demonstrativa. Para conferir, rode `node testes/testar_motor.js` (53 testes).

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | A página |
| `app.css` | Visual: gradiente vinho, Cormorant Garamond, linho e champagne |
| `app.js` | As telas e a interação |
| `motor.js` | Os cálculos, sem interface |
| `exemplo.js` | Os dados de exemplo |
| `assets/` | Fontes e monograma da Numit |
| `testes/` | Teste do motor. Não precisa ir para o ar |

## Como publicar (grátis)

1. Crie uma conta gratuita na Netlify (netlify.com) ou na Vercel.
2. Na Netlify, use "Add new site > Deploy manually" e arraste a pasta `plataforma` inteira.
3. Troque o nome do site por algo difícil de adivinhar, por exemplo `numit-profit-2027-xk7`. Se quiser um domínio próprio, aponte um subdomínio como `calculadora.numit.com.br`.
4. Na Hotmart, crie no Hotmart Club o módulo bônus com um conteúdo de link externo para esse endereço, liberado 8 dias após a compra.

**Proteção do link:** a página não aparece no Google (tem `noindex`), mas quem tiver o link consegue abrir. Para um bônus isso basta. Se precisar de bloqueio de verdade, as opções são uma senha no site (recurso pago da Netlify) ou um login integrado à Hotmart, que já exige desenvolvimento com servidor.

## Para atualizar

Edite os arquivos e arraste a pasta de novo na Netlify. Os dados das médicas não se perdem numa atualização, porque ficam no navegador de cada uma.
