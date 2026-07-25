import { http } from './api';
import type { Paginated } from './types';

export type Pregunta = {
  _id: string;
  enunciado: string;
  interview_type: string;
  technology: string;
  difficulty: string;
  tags?: string[];
};

export type Facetas = {
  technologies: string[];
  interview_types: string[];
  difficulties: string[];
};

export type FiltroPreguntas = {
  page?: number;
  limit?: number;
  search?: string;
  technology?: string;
  interview_type?: string;
  difficulty?: string;
};

export async function listarPreguntas(
  filtro: FiltroPreguntas = {},
): Promise<Paginated<Pregunta>> {
  const params: Record<string, string | number> = {};
  if (filtro.page) params.page = filtro.page;
  if (filtro.limit) params.limit = filtro.limit;
  if (filtro.search) params.search = filtro.search;
  if (filtro.technology) params.technology = filtro.technology;
  if (filtro.interview_type) params.interview_type = filtro.interview_type;
  if (filtro.difficulty) params.difficulty = filtro.difficulty;

  const { data } = await http.get('/question-bank', { params });
  return data;
}

export async function obtenerFacetas(): Promise<Facetas> {
  const { data } = await http.get('/question-bank/facetas');
  return data;
}
