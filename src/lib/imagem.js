// Reduz a foto no próprio celular antes de enviar: mais rápido e mais barato.
export async function prepararImagem(fonte, ladoMaximo = 1600) {
  const img = await carregar(fonte)
  const escala = Math.min(1, ladoMaximo / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * escala)
  canvas.height = Math.round(img.height * escala)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
  return { base64: dataUrl.split(',')[1], tipo: 'image/jpeg', previa: dataUrl }
}

function carregar(fonte) {
  return new Promise((resolve, reject) => {
    const url = typeof fonte === 'string' ? fonte : URL.createObjectURL(fonte)
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Não consegui abrir essa imagem.'))
    img.src = url
  })
}
