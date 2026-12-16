# 💊 Receita Clara

**Transforma uma receita médica em algo que qualquer pessoa consegue seguir, mesmo quem não lê bem.**

Projeto para o 1º Hackathon Tech Girls · tema Saúde Pública.

## O problema

- Cerca de 3 em cada 10 brasileiros são analfabetos funcionais (INAF). Muita gente sai da UBS com uma receita que não consegue entender.
- Idosos que tomam vários remédios confundem horários e doses. Pela OMS, perto de metade dos pacientes crônicos não segue o tratamento como foi prescrito, e isso volta para o SUS como internação evitável.
- Muita gente compra remédio que poderia pegar **de graça** pela Farmácia Popular, por não saber que tem esse direito.

## Como funciona

1. A pessoa (ou um familiar, ou o agente comunitário de saúde) fotografa a receita ou digita o que está escrito.
2. A IA lê a receita e separa remédio, dose, frequência, duração e orientações.
3. **A pessoa confere e corrige tudo** numa tela de revisão. Itens difíceis de ler aparecem destacados.
4. O app gera:
   - um **cartão por período do dia** (☀️ manhã, 🍽️ almoço, 🌙 noite…) com desenho e cor de cada remédio, pronto para imprimir;
   - **áudio em português simples**, pela voz do próprio navegador;
   - o aviso **"Pode ser de graça"** quando o remédio está na lista da Farmácia Popular;
   - um **QR code / link** para a família ver o mesmo cartão no celular;
   - **lembretes** no app de agenda do celular (arquivo .ics).

## Cuidados com segurança e privacidade

- A IA **só transcreve**. Ela não sugere, troca nem corrige dose. As frases do cartão são montadas por código, a partir do que a pessoa conferiu.
- Nome do paciente, do médico, CRM e CPF **não são extraídos**.
- O app não tem banco de dados: a foto não é guardada, e o cartão compartilhado fica inteiro dentro do link.
- Aviso fixo: o cartão não substitui médico, farmacêutico ou bula.
- Todas as receitas de exemplo são **fictícias**.

## Como medimos a qualidade

A página [`/avaliacao.html`](avaliacao.html) mostra o resultado de 16 receitas fictícias com gabarito, das fáceis às difíceis: digitada, escrita à mão, pediátrica, idoso com 6 remédios, foto torta e desfocada, letra a lápis apagada, foto escura, foto cortada no meio, dose riscada e corrigida, só nomes comerciais, meio comprimido, remédio semanal e de dia sim, dia não, siglas médicas (SL, SN) e uma foto que não é receita.

Para cada remédio conferimos se foi encontrado, a dosagem, quantas vezes ao dia e a duração; quando a receita pede, também o princípio ativo a partir da marca, a quantidade por dose, o intervalo de dias, o dia da semana e a orientação de uso. Também contamos:
- **remédios inventados:** a IA listou algo que não está na receita;
- **erros sem aviso:** a IA errou e marcou a leitura como clara, ou deixou um remédio de fora. É o pior tipo de erro, e o número que queremos em zero.

**Resultado atual:** 16 receitas, 169 de 169 itens conferidos certos, 40 de 40 remédios encontrados, 0 inventados e 0 erros sem aviso.

**O que a avaliação revelou e corrigimos:**
1. Remédio de "1 vez por semana" e "dia sim, dia não" virava diário no cartão, sem aviso. O app agora entende o intervalo de dias e o dia da semana.
2. Na foto cortada, a IA percebia o corte, mas marcava a leitura como clara ou deixava o remédio de fora. Agora qualquer dúvida derruba a confiança e o item fica destacado para conferir.
3. O plano gratuito às vezes ficava sobrecarregado. O servidor tenta de novo sozinho.

Para rodar de novo: `npm run dev`, abra `/avaliacao.html` e clique em "Rodar avaliação". O resultado é salvo em `src/avaliacao/resultados.json`. O gabarito fica em `src/avaliacao/casos.json`, e as imagens são geradas com `npm run gerar-receitas`.

## Tecnologias

- **Front:** React + Vite (gera arquivos estáticos)
- **Back:** um endpoint PHP (`api/ler-receita.php`), sem banco de dados
- **IA:** Google Gemini (plano gratuito do Google AI Studio) com leitura de imagem e saída estruturada em JSON (JSON Schema). O mesmo endpoint também funciona com o Claude, da Anthropic: basta trocar `provedor` no `config.php`
- **No navegador:** Web Speech API (voz), `qrcode.react` (QR code), canvas (reduz a foto antes de enviar), geração de .ics
- **Dados:** lista de medicamentos da Farmácia Popular em JSON (`src/data/farmacia-popular.json`)

## Rodar localmente

Requisitos: Node 20+ e PHP 8.1+ (com a extensão curl). O Composer só é necessário se usar o Claude.

```bash
npm install
cp api/config.example.php api/config.php   # e coloque a sua chave gratuita do Gemini
php -S localhost:8000 -t .                  # terminal 1: API
npm run dev                                 # terminal 2: front (proxy /api -> :8000)
```

## Publicar na HostGator (hospedagem compartilhada)

1. `npm run build` gera a pasta `dist/`.
2. Envie o **conteúdo** de `dist/` para `public_html/`.
3. Envie a pasta `api/` para `public_html/api/` (a pasta `vendor/` só é necessária se usar o Claude).
4. Crie `/home/SEU_USUARIO/receita-clara-config.php` (fora do `public_html`) a partir de `api/config.example.php`, com a sua chave.
5. No cPanel: PHP 8.1 ou mais novo e SSL (AutoSSL) ativado. A câmera do celular só abre com HTTPS.

## Limitações conhecidas

- No plano gratuito do Gemini, o Google pode usar o conteúdo enviado para melhorar os produtos dele. Por isso o projeto usa só dados fictícios; para uso real, seria preciso o plano pago.
- O plano gratuito tem limite de pedidos por minuto e por dia. Se passar do limite, o app pede para tentar de novo em instantes.

- Letra manuscrita muito difícil pode ser lida errado. Por isso a conferência é obrigatória.
- A lista da Farmácia Popular é de referência: a dosagem e a disponibilidade devem ser confirmadas na farmácia.
