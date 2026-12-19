<?php
/**
 * Leitura da receita com o Groq (API compatível com OpenAI), usada como IA reserva.
 * Modelo com visão e saída em JSON Schema; funciona no plano gratuito do Groq.
 */

declare(strict_types=1);

function lerComGroq(array $config, ?array $imagem, ?string $texto): array
{
    if ($imagem) {
        $conteudo = [
            ['type' => 'text', 'text' => 'Transcreva a receita desta imagem seguindo as regras.'],
            ['type' => 'image_url', 'image_url' => ['url' => "data:{$imagem['tipo']};base64,{$imagem['base64']}"]],
        ];
    } else {
        $conteudo = "Transcreva a receita abaixo seguindo as regras.\n\n<receita>\n{$texto}\n</receita>";
    }

    $corpo = [
        'model' => (string) $config['groq_modelo'],
        'messages' => [
            ['role' => 'system', 'content' => PROMPT_SISTEMA],
            ['role' => 'user', 'content' => $conteudo],
        ],
        'response_format' => [
            'type' => 'json_schema',
            'json_schema' => ['name' => 'receita', 'strict' => false, 'schema' => ESQUEMA_RECEITA],
        ],
        'max_completion_tokens' => 8000,
    ];

    $ch = curl_init('https://api.groq.com/openai/v1/chat/completions');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 45,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $config['groq_api_key'],
        ],
        CURLOPT_POSTFIELDS => json_encode($corpo, JSON_UNESCAPED_UNICODE),
    ]);
    for ($tentativa = 1; $tentativa <= 2; $tentativa++) {
        $resposta = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $erroRede = curl_error($ch);
        $temporario = $resposta === false || $status === 429 || $status >= 500;
        if (!$temporario || $tentativa === 2) {
            break;
        }
        usleep(1_500_000);
    }

    if ($resposta === false) {
        error_log('Receita Clara Groq (rede): ' . $erroRede);
        falha(504, 'conexao', 'Sem conexão com o serviço de leitura. Tente de novo.');
    }
    $dados = json_decode((string) $resposta, true) ?: [];

    if ($status !== 200) {
        error_log("Receita Clara Groq HTTP {$status}: " . ($dados['error']['message'] ?? substr((string) $resposta, 0, 300)));
        match (true) {
            in_array($status, [401, 403], true) => falha(500, 'configuracao', 'A chave da API do servidor é inválida.'),
            $status === 429 => falha(503, 'ocupado', 'Muita gente usando agora. Espere um minuto e tente de novo.'),
            $status === 404 => falha(500, 'configuracao', 'O modelo configurado no servidor não existe.'),
            $status === 413 => falha(413, 'tamanho', 'A imagem é grande demais. Tente uma foto menor.'),
            $status === 400 => falha(400, 'imagem', 'Não consegui processar essa imagem. Tente outra foto.'),
            $status >= 500 => falha(503, 'ocupado', 'O serviço de leitura está instável. Tente de novo em instantes.'),
            default => falha(502, 'servico', 'Falha ao ler a receita. Tente de novo.'),
        };
    }

    $escolha = $dados['choices'][0] ?? null;
    $fim = $escolha['finish_reason'] ?? '';
    if ($fim === 'length') {
        falha(422, 'longa', 'A receita é longa demais para ler de uma vez.');
    }
    $json = json_decode((string) ($escolha['message']['content'] ?? ''), true);
    if (!is_array($json)) {
        falha(502, 'servico', 'A leitura veio incompleta. Tente de novo.');
    }
    return $json;
}
