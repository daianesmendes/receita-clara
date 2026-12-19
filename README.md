# Receita Clara

**Toda consulta termina com "entendeu?". Aqui, a pergunta é "me mostra?".**

Uma ferramenta para o **agente de saúde e o farmacêutico** garantirem que a pessoa entendeu como tomar os remédios: **idosos com vários remédios, pessoas com baixa escolaridade e qualquer um que possa se confundir com a receita**. A IA lê a receita, o profissional confere, e a própria pessoa **mostra** como vai tomar, tocando na hora do dia de cada remédio, sem precisar ler. O app aponta onde houve confusão, e ela leva para casa um papel com desenhos, quadradinhos para marcar e etiquetas para colar na caixa.

**O app é usado no posto ou na farmácia, pelo profissional. Para casa vai só o papel.** Mesmo quem tem família costuma tomar o remédio sozinho: o filho trabalha, o cônjuge também é idoso, o remédio das 14h ninguém acompanha. Por isso o papel foi desenhado para o caso mais difícil, o de quem **mora sozinho e não lê**. Se funciona para essa pessoa, funciona para todo mundo, inclusive para quem lê, mas tem vista cansada ou toma muitos remédios.

Projeto individual para o 1º Hackathon Tech Girls · tema Saúde Pública. **Todos os dados são fictícios.**

- **App no ar:** https://daianedasilvamendes1797419626670.1770097.meusitehostgator.com.br
- **Vídeo de 1 minuto:** https://daianedasilvamendes1797419626670.1770097.meusitehostgator.com.br/demo.mp4 (também em [`public/demo.mp4`](public/demo.mp4))
- **Como medi a qualidade:** https://daianedasilvamendes1797419626670.1770097.meusitehostgator.com.br/avaliacao.html

---

## Telas

| Tela inicial | Conferência | Me Mostra |
|---|---|---|
| ![Tela inicial com a faixa do dia](docs/prints/1-inicio.png) | ![Conferência: cada remédio vira uma frase, com desenho e símbolo](docs/prints/2-conferencia.png) | ![Me Mostra: a pessoa toca nos momentos do dia](docs/prints/3-me-mostra.png) |

![Cartão A4: momentos do dia, desenho e símbolo de cada remédio, até quando tomar e QR code](docs/prints/4-cartao.png)

## O problema

- **51,1% de 227 idosos** atendidos na atenção primária em Belo Horizonte não compreendiam bem os próprios remédios (nome, dose, frequência, cuidados). Escolaridade baixa e depender de ajuda para tomar os remédios estavam associadas a essa falta de compreensão. ([Pinto et al., Ciência & Saúde Coletiva](https://scielo.br/j/csc/a/4nf4VVSkNMJF7ghy3CXNnnd/?lang=en))
- **29% dos brasileiros de 15 a 64 anos são analfabetos funcionais**, o mesmo patamar de 2018. ([Inaf 2024, via UNICEF](https://www.unicef.org/brazil/comunicados-de-imprensa/analfabetismo-funcional-nao-apresenta-melhora-e-alcanca-29-por-cento-dos-brasileiros-mesmo-patamar-de-2018-aponta-novo-levantamento-do-inaf))
- No fim da consulta, a pergunta costuma ser "entendeu?". Muita gente responde "entendi" por vergonha e erra o remédio em casa.

## A ideia: do "entendeu?" ao "me mostra"

Pedir que o paciente explique ou demonstre o que entendeu é uma técnica conhecida na área da saúde, o *teach-back*. O Receita Clara transforma isso em algo que dá para fazer em 1 ou 2 minutos, sem a pessoa precisar ler.

| Quem usa o app (lê bem) | Quem leva o papel para casa (pode não ler) |
|---|---|
| Agente comunitário de saúde, na visita | Idoso que toma vários remédios |
| Farmacêutico(a), na entrega do remédio | Quem retira na Farmácia Popular e tem dúvidas |
| Enfermagem, no fim da consulta na UBS | Quem não lê bem ou toma os remédios sozinho em casa |

## Como funciona

1. **Fotografe a receita**, cole o texto ou preencha à mão.
2. **A IA lê** e separa remédio, dose, quantas vezes ao dia, intervalo de dias, duração e orientações. Ela só transcreve: não sugere, troca nem corrige dose.
3. **Quem lê bem confere ("Confere com a receita?")**, com a foto ao lado. Cada remédio vira uma frase simples ("1 cápsula às **6h, 14h e 22h**, por **7 dias**"), com "Ouvir" e "Corrigir". Os campos só abrem em "Corrigir" ou quando falta informação ou a leitura ficou em dúvida. Fica registrado quem conferiu: farmacêutico, agente de saúde ou enfermagem, familiar, a própria pessoa ou "ninguém ainda".
   - **Conta da receita, feita em código:** unidades por vez × vezes por dia × dias, comparada com a quantidade total da receita. "A conta fecha: 3 por dia em 7 dias são 21 cápsulas, como na receita." Se não fechar, o app avisa e pede conferência, mas nunca corrige sozinho. A conta não é feita para uso contínuo, "se precisar" ou quando falta algum dado.
   - **Dado que falta:** se a receita não diz a quantidade ou por quantos dias, aparece o aviso, e o app não continua até alguém preencher ou marcar "O médico não definiu. Perguntar na farmácia." Nunca inventa o valor.
4. **Me Mostra ("Quando você toma este?"):** um remédio por vez. O celular **fala sozinho** o nome e como o remédio é ("Amoxicilina, a cápsula branca. Quando você toma?"), e uma dica lembra o profissional de mostrar a caixa do remédio. A pessoa toca nos momentos do dia (ao acordar, café da manhã, almoço, tarde, janta, na cama, ou "só quando precisar"), e cada toque é falado; tocar de novo tira. Também dá para arrastar o remédio até o momento. Ao confirmar, o app mostra **"Faltou"** (o remédio aparece apagado, piscando) e **"Sobrou"** (com um X), e explica em voz alta, sem tom de bronca. Se o horário da receita não for o do momento, aparece a hora real, sem arredondar. A tela final lista os remédios em que a pessoa precisou de mais de uma tentativa, para o profissional reforçar antes de ela ir embora. A voz automática pode ser desligada.
5. **Cartão para levar (2 folhas A4):** "Meus remédios do dia", com uma linha por momento do dia, e "Até quando tomar". Para o profissional, o botão principal é **"Imprimir cartão"**. Detalhes em "Um papel que funciona sem ninguém para ler", logo abaixo.

**Desenho igual ao remédio de verdade.** Na conferência, o profissional escolhe a cor (9 cores) e o formato (redondo ou comprido) de cada remédio. O mesmo desenho aparece no Me Mostra, no cartão e na voz ("o comprimido rosa comprido"). Se dois remédios ficarem iguais, o app avisa. Cada remédio também ganha um **símbolo** automático, que nunca se repete na mesma receita e funciona até em impressão preto e branco.

**Rotina da pessoa.** Os horários padrão são para quem acorda às 6h e dorme às 22h. Se a rotina for outra, o profissional toca em "Ajustar à rotina da pessoa" e informa quando ela acorda, come e dorme. Os remédios de tantas em tantas horas começam quando ela acorda, os de refeição acompanham a refeição, e "se precisar" continua sem horário.

### Um papel que funciona sem ninguém para ler

O papel foi pensado para o caso mais difícil, o de quem mora sozinho e não lê. Assim ele serve para todos:

| A pessoa precisa saber | Como o papel mostra, sem palavras |
|---|---|
| **Quando** tomar | Desenho do momento do dia (sol nascendo, xícara, prato, lua, cama) e a hora em número |
| **Qual** remédio | Desenho com a cor e o formato do remédio de verdade e um **símbolo** só dele (estrela, bolinha, triângulo, quadrado, coração, losango). Mesmo que três remédios sejam brancos e redondos, "a caixa da estrela é a linha da estrela" |
| **Quantos** | Um desenho por comprimido: 2 comprimidos são 2 desenhos, meio comprimido é meio desenho |
| **Até quando** | **Quadradinhos para marcar com X**, um por dose. Quando acabam, acabou o remédio. Uso contínuo tem o símbolo ∞ |
| E se perder a folha? | **Etiquetas para recortar e colar na caixa** de cada remédio, com o símbolo, o desenho e os momentos do dia. A própria caixa diz quando tomar |

**Quem cola as etiquetas é quem entrega o remédio**, porque é quem está com as caixas na mão: o farmacêutico na hora da retirada, ou o agente comunitário na visita. Também dá para colar num porta-comprimidos, que não muda todo mês. Quando vier caixa nova, a farmácia lê o QR code do cartão e imprime as etiquetas de novo, sem digitar nada.

Se a pessoa tem celular, o profissional manda o link pelo WhatsApp dela: ao abrir, aparece o botão grande **"Ouvir o cartão"**, que lê tudo em voz alta, incluindo até quando tomar. O QR code impresso abre o mesmo cartão. Não há conta nem login, e nada fica salvo em servidor.

Todas as telas têm "Voltar" no canto superior esquerdo, ligado ao voltar do navegador.

**E se não houver quem confira?** O cartão sai com o aviso "Ainda não conferido: mostre este cartão ao farmacêutico". Na farmácia, o farmacêutico aponta a câmera para o QR code, toca em "Sou profissional de saúde: conferir agora" e confirma. O cartão passa a mostrar "Conferido com a receita por farmacêutico(a)".

Quando o remédio está no **elenco oficial da Farmácia Popular** (Ministério da Saúde, atualizado em 31/08/2026), o cartão avisa: **"Pode ser gratuito… pergunte se há estoque"**. O app também confere a **dosagem**: se o princípio ativo está no programa, mas não na dosagem da receita (ex.: losartana 25 mg, quando o programa só tem 50 mg), o aviso diz isso e pede para confirmar com o farmacêutico.

## Trabalhos relacionados

O **[Cuidado para Todos](https://site.cff.org.br/noticia/Noticias-gerais/07/05/2026/plataforma-gratuita-cria-receitas-ilustradas-para-pacientes-com-baixa-alfabetizacao)** é uma plataforma gratuita, criada em Pernambuco e já usada em unidades de saúde de vários estados, em que o profissional monta receitas ilustradas para pacientes com baixa alfabetização. A receita ilustrada já existe, e o Receita Clara se inspira nela.

O que o Receita Clara acrescenta:
- **verificar se a pessoa entendeu** (Me Mostra), em vez de só entregar a receita ilustrada;
- **leitura da receita por foto com IA**, para não precisar digitar tudo;
- **papel que funciona sem ninguém para ler:** quantidade em desenho, quadradinhos para marcar e etiquetas para a caixa;
- **QR code impresso com voz** e o caminho "farmacêutico confere depois";
- **avaliação pública da leitura**, com gabarito e erros documentados.

## Segurança e privacidade

- **A IA não decide nada sozinha.** Ela só transcreve, e uma pessoa que lê bem confere. As frases do cartão, a comparação do Me Mostra e a conta da receita são feitas por regras simples, sem IA, e têm 28 testes automáticos (`npm test`).
- **Na dúvida, o app avisa.** Se a IA escrever qualquer dúvida, ou se faltar horário, o servidor nunca marca o item como "leitura clara".
- **Onde ficam os dados: dentro do link.** Não há banco de dados. Os remédios e horários do cartão vão codificados no próprio link, depois do `#`, parte que o navegador nunca envia ao servidor. É isso que o QR code e o WhatsApp carregam: quem tem o link vê os remédios e os horários (nunca nome, CPF ou médico, que não são extraídos). **Limitação conhecida:** um link encaminhado continua válido. Em produção, o caminho seria um link com validade e dados cifrados.
- **Para onde vai a foto.** O servidor do Receita Clara não guarda a foto: ele a repassa ao serviço de IA (Google Gemini ou, na reserva, Groq) só para a leitura. Esses serviços recebem a imagem, e no plano gratuito o Google pode usar o conteúdo para melhorar os produtos. Por isso o projeto usa só dados fictícios. **Em produção**, exigiria um plano de API que não usa os dados para treino, além de adequação à LGPD (base legal, aviso ao paciente e contrato com o provedor).
- Nome do paciente, do médico, CRM e CPF **não são extraídos**.
- A chave da API fica no servidor, fora do `public_html` e fora do GitHub. Há limite de leituras por pessoa por hora.
- Aviso fixo: o cartão não substitui médico, farmacêutico ou bula. Emergência: 192 (SAMU).

## Como medi a qualidade da leitura

A página [`/avaliacao.html`](https://daianedasilvamendes1797419626670.1770097.meusitehostgator.com.br/avaliacao.html) mostra o resultado de **19 receitas fictícias com gabarito**: **3 fotos de celular de receitas escritas à mão** (letra de forma, letra cursiva em papel amassado com pouca luz, e foto torta com nome escrito errado) e 16 imagens geradas no computador: digitada, escrita à mão, pediátrica, idoso com 6 remédios, foto torta e desfocada, letra a lápis apagada, foto escura, foto cortada no meio, dose riscada e corrigida, só nomes comerciais, meio comprimido, remédio semanal e de dia sim, dia não, siglas médicas (SL, SN) e uma foto que não é receita.

Cada **item** é uma coisa conferida contra o gabarito. Para cada remédio, confiro se foi encontrado, a dosagem, quantas vezes ao dia e a duração. Quando a receita pede, também o princípio ativo a partir da marca, a quantidade por dose, o intervalo de dias, o dia da semana e a orientação de uso. Também conto:
- **remédios inventados:** a IA listou algo que não está na receita;
- **erros sem aviso:** a IA errou e marcou a leitura como clara, ou deixou um remédio de fora. É o pior tipo de erro, e o número que precisa ficar em zero.

**Resultado atual, nas 19 receitas de teste:** 208 de 208 itens certos, 49 de 49 remédios encontrados, 0 inventados e 0 erros sem aviso. Antes dos ajustes motivados pelas fotos reais, eram 197 de 204, com 5 erros sem aviso.

**Leia com contexto:** a amostra é pequena. São 19 receitas, das quais só 3 são fotos reais escritas à mão, e receita manuscrita é o caso difícil de verdade no Brasil. O 100% diz que os casos que montei estão cobertos, não que a leitura é perfeita. O próximo passo é medir com receitas manuscritas reais, anonimizadas.

**O que a avaliação revelou e eu corrigi:**
1. **Remédio semanal virava diário.** Com "1 vez por semana" e "dia sim, dia não", o cartão mandava tomar todo dia, sem aviso. O app agora entende o intervalo de dias e o dia da semana, e avisa "não é todo dia".
2. **Foto cortada.** A IA percebia o corte, mas marcava a leitura como clara ou deixava o remédio de fora. Agora qualquer dúvida derruba a confiança e o item fica destacado.
3. **Serviço gratuito sobrecarregado.** O servidor tenta de novo sozinho e, se o Gemini continuar fora, passa para a **IA reserva (Groq)**. Se as duas falharem, as receitas de exemplo abrem em **modo demonstração**, com uma leitura salva, para a demo nunca parar.
4. **Fotos reais de celular.** Elas pegaram erros que as imagens geradas não pegavam: a IA marcava "uso contínuo" sem estar escrito, leu "1 e ½ comprimido" como "meio comprimido", completou uma dosagem ausente e trocou um nome escrito errado ("Alentradona") sem avisar. As regras mudaram: ela só marca o que está escrito, avisa quando corrige um nome e trata frações escritas à mão como "confira".
5. **IA reserva medida antes de entrar.** Passei as 3 fotos reais pelo Groq: a letra de forma saiu perfeita (12 de 12), mas na letra cursiva e na foto torta ele trocou um nome de remédio sem avisar ("Cerevicol"). Por isso **nenhuma leitura da reserva aparece como clara**: todos os remédios vão para conferência atenta, e a tela avisa que a leitura veio da IA reserva. No plano gratuito, o Groq aceita cerca de uma leitura de foto por minuto, o que basta como reserva, mas não como IA principal.

**Limite honesto:** são só 3 fotos reais, todas escritas por mim e por uma pessoa próxima. A IA também não responde sempre igual: numa rodada, ela deixou de fora um remédio da foto cortada, e na seguinte, não. Por isso a conferência por quem lê bem continua obrigatória.

Para rodar de novo: `npm run dev`, abra `/avaliacao.html` e clique em "Rodar avaliação". O gabarito fica em `src/avaliacao/casos.json`, e as imagens são geradas com `npm run gerar-receitas`.

## Tecnologias

- **Front:** React + Vite (gera arquivos estáticos)
- **Back:** um endpoint PHP (`api/ler-receita.php`), sem banco de dados, rodando em hospedagem compartilhada (HostGator)
- **IA:** Google Gemini (plano gratuito do Google AI Studio), com leitura de imagem e saída estruturada em JSON Schema. **IA reserva: Groq** (`qwen/qwen3.8-27b`, também gratuito), tentada automaticamente quando o Gemini falha. O mesmo endpoint também funciona com o Claude, da Anthropic: basta trocar `provedor` ou `reserva` no `config.php`
- **No navegador:** Web Speech API (voz), `qrcode.react` (QR code), toque e arrastar com Pointer Events (dedo e mouse), canvas (reduz a foto antes de enviar), geração de .ics (lembretes), History API (Voltar)
- **Design:** fonte Archivo, cores chapadas da faixa do dia, ícones em SVG próprios, sem emoji; áreas de toque de pelo menos 44px, foco visível, tudo usável pelo teclado e com nomes para leitor de tela; testado em 360px, 1280px e imitando o Chrome do Android. O cartão é pensado para A4.
- **Dados:** elenco oficial da Farmácia Popular (PDF do Ministério da Saúde, atualizado em 31/08/2026) transcrito em JSON, com as dosagens (`src/data/farmacia-popular.json`)

## Rodar localmente

Requisitos: Node 20+ e PHP 8.1+ (com a extensão curl). O Composer só é necessário se usar o Claude.

```bash
npm install
cp api/config.example.php api/config.php   # e coloque a sua chave gratuita do Gemini
php -S localhost:8000 -t .                  # terminal 1: API
npm run dev                                 # terminal 2: front (proxy /api -> :8000)
npm test                                    # testes do Me Mostra e da conta da receita
```

## Publicar na HostGator (hospedagem compartilhada)

Com um token de API do cPanel salvo em `../.hostgator` (fora do repositório), `npm run publicar` testa, gera o build, envia site, API e configuração, e confere o site no ar.

Ou, à mão:

1. `npm run build` gera a pasta `dist/`.
2. Envie o **conteúdo** de `dist/` para `public_html/`.
3. Envie a pasta `api/` para `public_html/api/` (a pasta `vendor/` só é necessária se usar o Claude).
4. Crie `/home/SEU_USUARIO/receita-clara-config.php` (fora do `public_html`) a partir de `api/config.example.php`, com a sua chave.
5. No cPanel: PHP 8.1 ou mais novo e SSL (AutoSSL) ativado. A câmera do celular só abre com HTTPS.

## Limitações e próximos passos

- **Mais fotos reais:** ampliar a avaliação com receitas escritas por outras pessoas, com outras letras.
- **Teste com pessoas:** testado com 2 adultos em dois iPhones, que fizeram o Me Mostra sem dificuldade. Ainda não foi testado com idosos nem em Android. O próximo passo seria um piloto com idosos, incluindo quem mora sozinho, numa UBS ou farmácia, junto com o agente de saúde.
- **Quem não lê nada, enxerga mal ou tem problema de memória** pode ter dificuldade mesmo com desenhos e símbolos: o papel ajuda a comparar ("a caixa da estrela é a linha da estrela"), mas não substitui acompanhamento. Para esse público, o que mais funciona na prática é o **porta-comprimidos semanal**, montado pelo agente de saúde ou pelo farmacêutico. O cartão e as etiquetas servem de guia para quem monta, e uma próxima versão poderia gerar um mapa do porta-comprimidos.
- **Letra manuscrita difícil** pode ser lida errado, e a IA pode confundir remédios de nome parecido. Por isso a conferência por quem lê bem é obrigatória, com a foto ao lado.
- **Plano gratuito do Gemini e do Groq:** limites de uso por minuto (no Groq, cerca de uma foto por minuto) e uso dos dados pelo provedor (veja "Para onde vai a foto"). Para uso real, seria preciso um plano pago.
- **Farmácia Popular:** o elenco foi transcrito do PDF oficial e precisa ser atualizado quando o Ministério mudar a lista. Estar no elenco não garante estoque.
- **Remédio com doses diferentes ao longo do dia** (ex.: insulina com 10 UI de manhã e 6 UI à noite) ainda aparece com uma única quantidade por dose.

## Licença

[MIT](LICENSE). Todos os dados do projeto são fictícios.
