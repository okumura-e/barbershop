// Formatação de notas: sem dependências de servidor, pode ir para o navegador.

export interface RatingSummary {
  /** Média de 1 a 5, ou null sem avaliações */
  average: number | null;
  count: number;
}

export const EMPTY_RATING: RatingSummary = { average: null, count: 0 };

export const formatRating = (average: number | null) =>
  average === null
    ? 'Novo'
    : average.toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      });

export const formatReviewCount = (count: number) =>
  count === 0
    ? 'Sem avaliações'
    : `${count} ${count === 1 ? 'avaliação' : 'avaliações'}`;
