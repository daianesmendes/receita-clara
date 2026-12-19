<?php
// Copie este arquivo para api/config.php e preencha a chave.
// Na hospedagem, o melhor é deixá-lo FORA do public_html, com o nome receita-clara-config.php
// (ex.: /home/SEU_USUARIO/receita-clara-config.php), para a chave nunca ficar acessível pela web.
return [
    // Qual IA lê a receita: 'gemini' (plano gratuito do Google AI Studio), 'groq' (gratuito) ou 'claude' (pago)
    'provedor' => 'gemini',
    // IA reserva, tentada automaticamente se a principal falhar (sobrecarga, erro). '' para desligar.
    'reserva' => 'groq',

    // Chave gratuita criada em https://aistudio.google.com (menu "Get API key")
    'gemini_api_key' => 'COLE_SUA_CHAVE_DO_GEMINI_AQUI',
    'gemini_modelo' => 'gemini-3.5-flash-lite',
    'gemini_raciocinio' => '',   // deixe vazio; '' / 'low' / 'medium' / 'high' em modelos que aceitam

    // Chave gratuita criada em https://console.groq.com/keys (começa com gsk_)
    'groq_api_key' => '',
    'groq_modelo' => 'qwen/qwen3.8-27b',

    // Opcional, só se usar 'claude'
    'anthropic_api_key' => '',
    'claude_modelo' => 'claude-opus-5-5',

    'limite_por_hora' => 20,     // leituras por pessoa (IP) por hora; use 100 para testar no computador
];
