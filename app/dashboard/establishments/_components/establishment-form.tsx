'use client';

import { Button } from '@/app/_components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/app/_components/ui/form';
import { Input } from '@/app/_components/ui/input';
import ImageUploadField from '@/app/_components/image-upload-field';
import { isValidImageValue } from '@/app/_lib/image';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/app/_components/ui/badge';
import EmployeeManageActions, { EmployeeMeta } from './employee-manage-actions';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';

const serviceSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Nome do serviço é obrigatório'),
  description: z.string().trim().min(1, 'Descrição do serviço é obrigatória'),
  price: z.coerce.number().min(1, 'Preço deve ser maior que 0'),
  durationMinutes: z.coerce
    .number()
    .int('Use minutos inteiros')
    .min(5, 'Mínimo de 5 minutos')
    .max(480, 'Máximo de 8 horas'),
  imageUrl: z
    .string()
    .trim()
    .url('Informe uma URL válida')
    .optional()
    .or(z.literal(''))
});

const employeeSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Nome do profissional é obrigatório'),
  imageUrl: z
    .string()
    .trim()
    .refine(isValidImageValue, 'Envie uma imagem ou informe uma URL válida')
    .optional()
});

export const establishmentFormSchema = z.object({
  name: z.string().trim().min(1, 'Nome é obrigatório'),
  address: z.string().trim().min(1, 'Endereço é obrigatório'),
  imageUrl: z.string().trim().url('Informe uma URL de imagem válida'),

  employees: z.array(employeeSchema),
  services: z.array(serviceSchema),
  // Só aparece (e só vale) para o admin
  ownerId: z.string().optional()
});

export type EstablishmentFormValues = z.infer<
  typeof establishmentFormSchema
>;

export interface OwnerOption {
  id: string;
  name: string | null;
  email: string | null;
}

interface EstablishmentFormProps {
  defaultValues?: EstablishmentFormValues;
  submitLabel: string;
  onSubmit: (data: EstablishmentFormValues) => Promise<void>;
  /** Na edição: dados dos profissionais já salvos (status e reservas) */
  employeeMeta?: Record<string, EmployeeMeta>;
  establishmentId?: string;
  /** Só para o admin: lista de donos possíveis */
  owners?: OwnerOption[];
}

const EstablishmentForm = ({
  defaultValues,
  submitLabel,
  onSubmit,
  employeeMeta = {},
  establishmentId,
  owners
}: EstablishmentFormProps) => {
  const form = useForm<EstablishmentFormValues>({
    resolver: zodResolver(establishmentFormSchema),
    defaultValues: defaultValues ?? {
      name: '',
      address: '',
      imageUrl: '',
      employees: [],
      services: [],
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'employees'
  });
 
  const { fields: serviceFields, append: serviceAppend, remove: serviceRemove } = useFieldArray({
    control: form.control,
    name: 'services'
  });

  const handleSubmit = async (data: EstablishmentFormValues) => {
    await onSubmit(data);
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className="flex flex-col gap-4"
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nome</FormLabel>
              <FormControl>
                <Input placeholder="Nome do estabelecimento" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Endereço</FormLabel>
              <FormControl>
                <Input placeholder="Rua, número, bairro" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="imageUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL da imagem</FormLabel>
              <FormControl>
                <Input
                  placeholder="https://exemplo.com/imagem.png"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {owners && (
          <FormField
            control={form.control}
            name="ownerId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Dono</FormLabel>
                <FormControl>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                  >
                    {owners.map(owner => (
                      <option key={owner.id} value={owner.id}>
                        {owner.name ?? owner.email}
                        {owner.email ? ` (${owner.email})` : ''}
                      </option>
                    ))}
                  </select>
                </FormControl>
                <p className="text-xs text-gray-400">
                  Só usuários com papel de dono aparecem aqui. Promova em
                  Usuários.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <div className="flex flex-col gap-4 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <p className="font-medium">Profissionais</p>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                append({
                  name: '',
                  imageUrl: ''
                })
              }
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar
            </Button>
          </div>

          {fields.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum profissional adicionado.
            </p>
          )}

          {fields.map((field, index) => {
            // `field.id` é a chave interna do useFieldArray; o id salvo no
            // banco fica em employees.N.id
            const savedId = form.watch(`employees.${index}.id`);
            const meta = savedId ? employeeMeta[savedId] : undefined;
            return (
            <div
              key={field.id}
              className={`flex flex-col gap-4 rounded-md border p-4 ${
                meta && !meta.active ? 'border-dashed opacity-80' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">
                    Profissional {index + 1}
                  </p>
                  {meta && !meta.active && (
                    <Badge variant="secondary">Inativo</Badge>
                  )}
                </div>

                {savedId && meta && establishmentId ? (
                  <EmployeeManageActions
                    establishmentId={establishmentId}
                    employeeId={savedId}
                    name={meta.name}
                    meta={meta}
                    onDeleted={() => remove(index)}
                  />
                ) : (
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    aria-label="Remover profissional"
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              <FormField
                control={form.control}
                name={`employees.${index}.id`}
                render={({ field }) => (
                  <input type="hidden" {...field} value={field.value ?? ''} />
                )}
              />

              <FormField
                control={form.control}
                name={`employees.${index}.name`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Nome do profissional"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name={`employees.${index}.imageUrl`}
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <ImageUploadField
                        value={field.value}
                        onChange={field.onChange}
                        name={form.watch(`employees.${index}.name`)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            );
          })}
        </div>


        <div className="flex flex-col gap-4 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <p className="font-medium">Serviços</p>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                serviceAppend({
                  name: '',
                  description: '',
                  price: 0,
                  durationMinutes: 45,
                  imageUrl: ''
                })
              }
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar
            </Button>
          </div>

          {serviceFields.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum Serviço adicionado.
            </p>
          )}

          {serviceFields.map((serviceField, index) => (
            <div
              key={serviceField.id}
              className="flex flex-col gap-4 rounded-md border p-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  Serviço {index + 1}
                </p>

                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  onClick={() => serviceRemove(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <FormField
                control={form.control}
                name={`services.${index}.id`}
                render={({ field }) => (
                  <input type="hidden" {...field} value={field.value ?? ''} />
                )}
              />

              <FormField
                control={form.control}
                name={`services.${index}.name`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Nome do Serviço"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name={`services.${index}.description`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Descrição do Serviço"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name={`services.${index}.price`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preço</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Preço do serviço"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name={`services.${index}.durationMinutes`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duração (minutos)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={5}
                        max={480}
                        step={5}
                        placeholder="45"
                        {...field}
                      />
                    </FormControl>
                    <p className="text-xs text-gray-400">
                      Quanto tempo o atendimento ocupa na agenda do profissional.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name={`services.${index}.imageUrl`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL da imagem</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://exemplo.com/foto.png"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          ))}
        </div>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting
            ? 'Salvando...'
            : submitLabel}
        </Button>
      </form>
    </Form>
  );
};

export default EstablishmentForm;