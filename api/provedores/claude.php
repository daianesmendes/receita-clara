<?php
/**
 * Leitura da receita com o Claude (SDK oficial da Anthropic para PHP).
 * Opcional: precisa de crédito na conta da Anthropic e de `composer install` na pasta api/.
 */

declare(strict_types=1);

use Anthropic\Client;
use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\Core\Exceptions\AuthenticationException;
use Anthropic\Core\Exceptions\BadRequestException;
use Anthropic\Core\Exceptions\OverloadedException;
use Anthropic\Core\Exceptions\RateLimitException;

function lerComClaude(array $config, ?array $imagem, ?string $texto): array
{
    $autoload = dirname(__DIR__) . '/vendor/autoload.php';
    if (!is_readable($autoload)) {
        falha(500, 'configuracao', 'Faltam as dependências do servidor (composer install).');
    }
    require_once $autoload;

    $conteudo = $imagem
        ? [
            ['type' => 'image', 'source' => ['type' => 'base64', 'mediaType' => $imagem['tipo'], 'data' => $imagem['base64']]],
            ['type' => 'text', 'text' => 'Transcreva a receita desta imagem seguindo as regras.'],
        ]
        : [['type' => 'text', 'text' => "Transcreva a receita abaixo seguindo as regras.\n\n<receita>\n{$texto}\n</receita>"]];

    $client = new Client(apiKey: $config['anthropic_api_key']);

    try {
        $mensagem = $client->beta->messages->create(
            model: $config['claude_modelo'],
            maxTokens: 16000,
            system: PROMPT_SISTEMA,
            messages: [['role' => 'user', 'content' => $conteudo]],
            outputConfig: ['effort' => 'medium', 'format' => ['type' => 'json_schema', 'schema' => ESQUEMA_RECEITA]],
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
        );
    } catch (AuthenticationException) {
        falha(500, 'configuracao', 'A chave da API do servidor é inválida.');
    } catch (RateLimitException | OverloadedException) {
        falha(503, 'ocupado', 'O serviço está ocupado agora. Tente de novo em alguns segundos.');
    } catch (BadRequestException $e) {
        error_log('Receita Clara Claude 400: ' . $e->getMessage());
        falha(400, 'imagem', 'Não consegui processar essa imagem. Tente outra foto.');
    } catch (APIStatusException $e) {
        error_log('Receita Clara Claude: ' . $e->getMessage());
        falha(502, 'servico', 'Falha ao ler a receita. Tente de novo.');
    } catch (APIConnectionException) {
        falha(504, 'conexao', 'Sem conexão com o serviço de leitura. Tente de novo.');
    }

    if ($mensagem->stopReason === 'refusal') {
        falha(422, 'recusa', 'Não consegui ler essa imagem como uma receita.');
    }
    if ($mensagem->stopReason === 'max_tokens') {
        falha(422, 'longa', 'A receita é longa demais para ler de uma vez.');
    }
    foreach ($mensagem->content as $bloco) {
        if ($bloco->type === 'text') {
            $json = json_decode($bloco->text, true);
            if (is_array($json)) {
                return $json;
            }
        }
    }
    falha(502, 'servico', 'A leitura veio incompleta. Tente de novo.');
}
