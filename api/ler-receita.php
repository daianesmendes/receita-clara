<?php
/**
 * Receita Clara: lê uma receita médica (foto ou texto) e devolve os
 * medicamentos em JSON estruturado.
 *
 * POST /api/ler-receita.php
 *   { "imagem": "<base64 jpeg>", "tipo": "image/jpeg" }   ou   { "texto": "..." }
 *
 * A IA só transcreve o que está escrito. Ela não sugere, troca ou corrige dose.
 * Nenhum nome de paciente, médico ou documento é extraído ou guardado.
 */

declare(strict_types=1);

ini_set('display_errors', '0'); // avisos do PHP nunca podem quebrar o JSON da resposta

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

require __DIR__ . '/prompt.php';
require __DIR__ . '/provedores/gemini.php';
require __DIR__ . '/provedores/claude.php';

const TAMANHO_MAXIMO_BYTES = 6_000_000;
const TIPOS_ACEITOS = ['image/jpeg', 'image/png', 'image/webp'];
const UNIDADES = ['comprimido', 'capsula', 'sache', 'frasco', 'caixa', 'ampola', 'bisnaga', 'ml', 'outro'];
const DIAS_SEMANA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];

function responder(int $status, array $corpo): never
{
    http_response_code($status);
    echo json_encode($corpo, JSON_UNESCAPED_UNICODE);
    exit;
}

function erro(int $status, string $codigo, string $mensagem): never
{
    responder($status, ['ok' => false, 'erro' => $codigo, 'mensagem' => $mensagem]);
}

/** Lê a configuração: variável de ambiente, arquivo fora do public_html ou api/config.php. */
function carregarConfig(): array
{
    $padrao = [
        'provedor' => 'gemini',                    // 'gemini' (gratuito) ou 'claude'
        'gemini_api_key' => '',
        'gemini_modelo' => 'gemini-3.5-flash-lite',
        'gemini_raciocinio' => '',                 // '', 'low', 'medium' ou 'high' (só em modelos que aceitam)
        'anthropic_api_key' => '',
        'claude_modelo' => 'claude-opus-5-5',
        'limite_por_hora' => 20,
    ];
    $candidatos = [
        dirname(__DIR__, 2) . '/receita-clara-config.php', // fora do public_html (recomendado)
        __DIR__ . '/config.php',
    ];
    foreach ($candidatos as $arquivo) {
        if (is_readable($arquivo)) {
            $padrao = array_merge($padrao, (array) require $arquivo);
            break;
        }
    }
    foreach (['GEMINI_API_KEY' => 'gemini_api_key', 'ANTHROPIC_API_KEY' => 'anthropic_api_key'] as $var => $campo) {
        $env = getenv($var);
        if (is_string($env) && $env !== '') {
            $padrao[$campo] = $env;
        }
    }
    return $padrao;
}

/** Limite simples por IP (arquivo temporário), para ninguém esgotar os créditos da API. */
function verificarLimite(int $limitePorHora): void
{
    $pasta = sys_get_temp_dir() . '/receita-clara-limite';
    if (!is_dir($pasta)) {
        @mkdir($pasta, 0700, true);
    }
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'desconhecido';
    $arquivo = $pasta . '/' . hash('sha256', $ip) . '.json';
    $agora = time();
    $registros = is_readable($arquivo) ? (json_decode((string) file_get_contents($arquivo), true) ?: []) : [];
    $registros = array_values(array_filter($registros, fn($t) => is_int($t) && $t > $agora - 3600));
    if (count($registros) >= $limitePorHora) {
        erro(429, 'limite', 'Muitas leituras em pouco tempo. Tente de novo daqui a pouco.');
    }
    $registros[] = $agora;
    @file_put_contents($arquivo, json_encode($registros), LOCK_EX);
}

/** Garante que cada campo tem o tipo esperado antes de devolver ao navegador. */
function limparResultado(array $r): array
{
    $meds = [];
    foreach (($r['medicamentos'] ?? []) as $m) {
        if (!is_array($m)) {
            continue;
        }
        $horarios = array_values(array_filter(
            (array) ($m['horarios'] ?? []),
            fn($h) => is_string($h) && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $h)
        ));
        sort($horarios);
        $seNecessario = (bool) ($m['se_necessario'] ?? false);
        if ($seNecessario) {
            $horarios = []; // "se precisar" não tem horário fixo
        }
        $confianca = in_array($m['confianca'] ?? '', ['alta', 'media', 'baixa'], true) ? $m['confianca'] : 'baixa';
        $motivo = trim((string) ($m['motivo_duvida'] ?? ''));
        // Regras de segurança: dúvida escrita ou horário faltando nunca aparecem como "leitura clara".
        if (!$seNecessario && !$horarios) {
            $confianca = 'baixa';
            $motivo = $motivo ?: 'A receita não deixa claro quando tomar este remédio.';
        } elseif ($confianca === 'alta' && $motivo !== '') {
            $confianca = 'media';
        }
        $meds[] = [
            'nome' => trim((string) ($m['nome'] ?? '')),
            'principio_ativo' => trim((string) ($m['principio_ativo'] ?? '')),
            'dosagem' => trim((string) ($m['dosagem'] ?? '')),
            'forma' => (string) ($m['forma'] ?? 'outro'),
            'quantidade_por_dose' => trim((string) ($m['quantidade_por_dose'] ?? '')),
            'frequencia_texto' => trim((string) ($m['frequencia_texto'] ?? '')),
            'horarios' => array_values(array_unique($horarios)),
            'se_necessario' => $seNecessario,
            'intervalo_dias' => min(90, max(1, (int) ($m['intervalo_dias'] ?? 1))),
            'dia_semana' => in_array($m['dia_semana'] ?? '', DIAS_SEMANA, true) ? $m['dia_semana'] : '',
            'uso_continuo' => (bool) ($m['uso_continuo'] ?? false),
            'duracao_dias' => max(0, (int) ($m['duracao_dias'] ?? 0)),
            'quantidade_receitada' => max(0, (int) ($m['quantidade_receitada'] ?? 0)),
            'unidade_receitada' => in_array($m['unidade_receitada'] ?? '', UNIDADES, true) ? $m['unidade_receitada'] : '',
            'instrucoes' => trim((string) ($m['instrucoes'] ?? '')),
            'confianca' => $confianca,
            'motivo_duvida' => $motivo,
            'trecho_original' => trim((string) ($m['trecho_original'] ?? '')),
        ];
    }
    $legibilidade = in_array($r['legibilidade'] ?? '', ['boa', 'parcial', 'ruim'], true) ? $r['legibilidade'] : 'ruim';
    $observacoes = trim((string) ($r['observacoes_gerais'] ?? ''));
    if ($legibilidade === 'boa' && ($observacoes !== '' || array_filter($meds, fn($m) => $m['confianca'] !== 'alta'))) {
        $legibilidade = 'parcial';
    }
    return [
        'eh_receita' => (bool) ($r['eh_receita'] ?? false),
        'legibilidade' => $legibilidade,
        'medicamentos' => $meds,
        'observacoes_gerais' => $observacoes,
    ];
}

// ---------------------------------------------------------------------------

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    erro(405, 'metodo', 'Use POST.');
}

$config = carregarConfig();
$provedor = $config['provedor'] === 'claude' ? 'claude' : 'gemini';
if ($config[$provedor === 'claude' ? 'anthropic_api_key' : 'gemini_api_key'] === '') {
    erro(500, 'configuracao', 'O servidor ainda não tem a chave da API configurada.');
}

$bruto = file_get_contents('php://input', false, null, 0, TAMANHO_MAXIMO_BYTES + 1);
if ($bruto === false || strlen($bruto) > TAMANHO_MAXIMO_BYTES) {
    erro(413, 'tamanho', 'A imagem é grande demais. Tente uma foto menor.');
}
$entrada = json_decode($bruto, true);
if (!is_array($entrada)) {
    erro(400, 'formato', 'Pedido inválido.');
}

$imagem = null;
$texto = null;
if (!empty($entrada['imagem'])) {
    $tipo = (string) ($entrada['tipo'] ?? 'image/jpeg');
    $base64 = (string) $entrada['imagem'];
    if (!in_array($tipo, TIPOS_ACEITOS, true) || base64_decode($base64, true) === false) {
        erro(400, 'imagem', 'Formato de imagem não suportado. Use JPG ou PNG.');
    }
    $imagem = ['tipo' => $tipo, 'base64' => $base64];
} elseif (!empty($entrada['texto'])) {
    $texto = mb_substr(trim((string) $entrada['texto']), 0, 4000);
} else {
    erro(400, 'vazio', 'Envie uma foto ou o texto da receita.');
}

verificarLimite((int) $config['limite_por_hora']);

$json = $provedor === 'claude'
    ? lerComClaude($config, $imagem, $texto)
    : lerComGemini($config, $imagem, $texto);

responder(200, ['ok' => true, 'resultado' => limparResultado($json)]);
