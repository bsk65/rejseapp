import { fitWithin } from './logic/fitWithin'

const MAX_SIDE = 1000
const JPEG_QUALITY = 0.8

/**
 * Gør et valgt foto til et lille JPEG-forsidebillede, så oversigten er hurtig
 * at hente. Gentegningen fjerner samtidig fotoets skjulte oplysninger
 * (GPS-position, tidspunkt). Kaster, hvis browseren ikke kan læse billedet.
 */
export async function toCoverJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight, MAX_SIDE)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('canvas')
    // JPEG har ingen gennemsigtighed — uden hvid bund bliver den sort.
    context.fillStyle = 'white'
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))),
        'image/jpeg',
        JPEG_QUALITY,
      ),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}
