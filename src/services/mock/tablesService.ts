import { request } from './transport';
import type { Floor, Table } from '../real/tablesService';

let mockFloors: Floor[] = [{ id: 'floor-1', name: 'Main Dining' }];
let mockTables: Table[] = [
  { id: 'tbl-1', name: 'Table 1', capacity: 4, status: 'free', floor: 'floor-1', x: 50, y: 50 }
];

export const tablesService = {
  listFloors(): Promise<Floor[]> { return request({ path: '/floors', resolve: () => mockFloors }); },
  createFloor(payload: { name: string }): Promise<Floor> {
    return request({ method: 'POST', path: '/floors', resolve: () => {
      const f = { ...payload, id: `floor-${Date.now()}` };
      mockFloors.push(f);
      return f;
    }});
  },
  deleteFloor(id: string): Promise<void> {
    return request({ method: 'DELETE', path: `/floors/${id}`, resolve: () => {
      mockFloors = mockFloors.filter(f => f.id !== id);
      mockTables = mockTables.filter(t => t.floor !== id);
    }});
  },
  listTables(floorId?: string): Promise<Table[]> {
    return request({ path: '/tables', resolve: () => floorId ? mockTables.filter(t => t.floor === floorId) : mockTables });
  },
  createTable(payload: Partial<Table>): Promise<Table> {
    return request({ method: 'POST', path: '/tables', resolve: () => {
      const t = { ...payload, id: `tbl-${Date.now()}`, x: payload.x ?? 50, y: payload.y ?? 50 } as Table;
      mockTables.push(t);
      return t;
    }});
  },
  updateTable(id: string, payload: Partial<Table>): Promise<Table> {
    return request({ method: 'PATCH', path: `/tables/${id}`, resolve: () => {
      const idx = mockTables.findIndex(t => t.id === id);
      if (idx === -1) throw new Error('Table not found');
      mockTables[idx] = { ...mockTables[idx], ...payload };
      return mockTables[idx];
    }});
  },
  deleteTable(id: string): Promise<void> {
    return request({ method: 'DELETE', path: `/tables/${id}`, resolve: () => {
      mockTables = mockTables.filter(t => t.id !== id);
    }});
  }
};