<?php
/**
 * Falha de um provedor de IA. Em vez de responder direto ao navegador, o provedor lança esta exceção:
 * assim o endpoint pode tentar a IA reserva (ex.: Groq) antes de desistir.
 */

declare(strict_types=1);

final class FalhaLeitura extends RuntimeException
{
    public function __construct(public readonly int $status, public readonly string $codigo, string $mensagem)
    {
        parent::__construct($mensagem);
    }
}

function falha(int $status, string $codigo, string $mensagem): never
{
    throw new FalhaLeitura($status, $codigo, $mensagem);
}
