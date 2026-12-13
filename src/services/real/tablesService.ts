import { http } from './http';

export interface Floor {
  id: string;
  name: string;
}

export interface Table {
  id: string;
  name: string;
  capacity: number;
  status: 'free' | 'occupied' | 'reserved';
  floor: string | null;
  x: number;
  y: number;
}

export const tablesService = {
  async listFloors(): Promise<Floor[]> {
    const res = await http.get<Floor[]>('/floors');
    return Array.isArray(res) ? res : (res as any).rows || [];
  },
  async createFloor(payload: { name: string }): Promise<Floor> {
    return http.post<Floor>('/floors', payload);
  },
  async deleteFloor(id: string): Promise<void> {
    return http.delete<void>(`/floors/${id}`);
  },
  async listTables(floorId?: string): Promise<Table[]> {
    const res = await http.get<Table[]>('/tables', { query: floorId ? { floor: floorId } : {} });
    return Array.isArray(res) ? res : (res as any).rows || [];
  },
  async createTable(payload: Partial<Table>): Promise<Table> {
    return http.post<Table>('/tables', payload);
  },
  async updateTable(id: string, payload: Partial<Table>): Promise<Table> {
    return http.patch<Table>(`/tables/${id}`, payload);
  },
  async deleteTable(id: string): Promise<void> {
    return http.delete<void>(`/tables/${id}`);
  }
};