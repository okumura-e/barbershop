'use client';

import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { getInitials } from '../_lib/utils';
import { isDataImageUrl } from '../_lib/image';
import { ImageUpIcon, LinkIcon, Loader2, XIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

const OUTPUT_SIZE = 256;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

/** Recorta a imagem no centro (quadrado) e reduz para OUTPUT_SIZE px. */
const resizeImage = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        return reject(new Error('Canvas indisponível'));
      }
      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        OUTPUT_SIZE,
        OUTPUT_SIZE
      );
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Não foi possível ler a imagem'));
    };
    img.src = objectUrl;
  });

interface ImageUploadFieldProps {
  value?: string;
  onChange: (value: string) => void;
  name?: string;
  label?: string;
}

const ImageUploadField = ({
  value = '',
  onChange,
  name,
  label = 'Foto de perfil'
}: ImageUploadFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(
    Boolean(value) && !isDataImageUrl(value)
  );

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Escolha um arquivo de imagem.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error('A imagem deve ter no máximo 10 MB.');
      return;
    }

    setIsProcessing(true);
    try {
      onChange(await resizeImage(file));
      setShowUrlInput(false);
    } catch {
      toast.error('Não foi possível processar a imagem.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16">
          {value && (
            <AvatarImage src={value} alt={name} className="object-cover" />
          )}
          <AvatarFallback className="text-lg">{getInitials(name)}</AvatarFallback>
        </Avatar>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isProcessing}
            onClick={() => inputRef.current?.click()}
          >
            {isProcessing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ImageUpIcon className="mr-2 h-4 w-4" />
            )}
            {value ? 'Trocar foto' : 'Enviar foto'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowUrlInput(show => !show)}
          >
            <LinkIcon className="mr-2 h-4 w-4" />
            Usar URL
          </Button>

          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange('')}
            >
              <XIcon className="mr-2 h-4 w-4" />
              Remover
            </Button>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          aria-label={`${label} (arquivo)`}
          onChange={handleFileChange}
        />
      </div>

      {showUrlInput && (
        <Input
          placeholder="https://exemplo.com/foto.png"
          value={isDataImageUrl(value) ? '' : value}
          onChange={event => onChange(event.target.value)}
        />
      )}
    </div>
  );
};

export default ImageUploadField;
