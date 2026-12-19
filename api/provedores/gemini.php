<?php
/**
 * Leitura da receita com o Google Gemini (API REST generateContent).
 * Funciona no plano gratuito do Google AI Studio.
 */

declare(strict_types=1);

function lerComGemini(array $config, ?array $imagem, ?string $texto): array
{
    $partes = [];
    if ($imagem) {
        $partes[] = ['inlineData' => ['mimeType' => $imagem['tipo'], 'data' => $imagem['base64']]];
        $partes[] = ['text' => 'Transcreva a receita desta imagem seguindo as regras.'];
    } else {
        $partes[] = ['text' => "Transcreva a receita abaixo seguindo as regras.\n\n<receita>\n{$texto}\n</receita>"];
    }

    $geracao = [
        'responseMimeType' => 'application/json',
        'responseJsonSchema' => ESQUEMA_RECEITA,
        'maxOutputTokens' => 16000,
    ];
    if (!empty($config['gemini_raciocinio'])) {
        $geracao['thinkingConfig'] = ['thinkingLevel' => strtoupper((string) $config['gemini_raciocinio'])];
    }

    $corpo = [
        'systemInstruction' => ['parts' => [['text' => PROMPT_SISTEMA]]],
        'contents' => [['role' => 'user', 'parts' => $partes]],
        'generationConfig' => $geracao,
    ];

    $modelo = rawurlencode((string) $config['gemini_modelo']);
    $ch = curl_init("https://generativelanguage.googleapis.com/v1beta/models/{$modelo}:generateContent");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        // Com uma IA reserva configurada, desiste mais cedo para dar tempo de tentar a reserva.
        CURLOPT_TIMEOUT => empty($config['_com_reserva']) ? 90 : 30,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'x-goog-api-key: ' . $config['gemini_api_key'], // no cabeçalho, para a chave não aparecer em logs de URL
        ],
        CURLOPT_POSTFIELDS => json_encode($corpo, JSON_UNESCAPED_UNICODE),
    ]);
    // O plano gratuito às vezes responde "sobrecarregado" (429/5xx): tenta de novo (3 vezes; 2 se houver reserva).
    $maximo = empty($config['_com_reserva']) ? 3 : 2;
    for ($tentativa = 1; $tentativa <= $maximo; $tentativa++) {
        $resposta = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $erroRede = curl_error($ch);
        $temporario = $resposta === false || $status === 429 || $status >= 500;
        if (!$temporario || $tentativa === $maximo) {
            break;
        }
        usleep($tentativa * 1_500_000); // 1,5 s e depois 3 s
    }

    if ($resposta === false) {
        error_log('Receita Clara Gemini (rede): ' . $erroRede);
        falha(504, 'conexao', 'Sem conexão com o serviço de leitura. Tente de novo.');
    }
    $dados = json_decode((string) $resposta, true) ?: [];

    if ($status !== 200) {
        error_log("Receita Clara Gemini HTTP {$status}: " . ($dados['error']['message'] ?? substr((string) $resposta, 0, 300)));
        $chaveInvalida = stripos((string) ($dados['error']['message'] ?? ''), 'api key') !== false;
        match (true) {
            $chaveInvalida => falha(500, 'configuracao', 'A chave da API do servidor é inválida.'),
            $status === 429 => falha(503, 'ocupado', 'Muita gente usando agora. Espere um minuto e tente de novo.'),
            in_array($status, [401, 403], true) => falha(500, 'configuracao', 'A chave da API do servidor é inválida.'),
            $status === 404 => falha(500, 'configuracao', 'O modelo configurado no servidor não existe.'),
            $status === 400 => falha(400, 'imagem', 'Não consegui processar essa imagem. Tente outra foto.'),
            $status >= 500 => falha(503, 'ocupado', 'O serviço de leitura está instável. Tente de novo em instantes.'),
            default => falha(502, 'servico', 'Falha ao ler a receita. Tente de novo.'),
        };
    }

    if (!empty($dados['promptFeedback']['blockReason']) || !empty($dados['blockReason'])) {
        falha(422, 'recusa', 'Não consegui ler essa imagem como uma receita.');
    }

    $candidato = $dados['candidates'][0] ?? null;
    $fim = $candidato['finishReason'] ?? 'OTHER';
    if ($fim === 'MAX_TOKENS') {
        falha(422, 'longa', 'A receita é longa demais para ler de uma vez.');
    }
    if ($fim !== 'STOP') {
        falha(422, 'recusa', 'Não consegui ler essa imagem como uma receita.');
    }

    $textoResposta = '';
    foreach ($candidato['content']['parts'] ?? [] as $parte) {
        if (empty($parte['thought']) && isset($parte['text'])) {
            $textoResposta .= $parte['text'];
        }
    }
    $json = json_decode($textoResposta, true);
    if (!is_array($json)) {
        falha(502, 'servico', 'A leitura veio incompleta. Tente de novo.');
    }
    return $json;
}
