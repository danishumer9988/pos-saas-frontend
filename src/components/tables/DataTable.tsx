import React, { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Select from '@mui/material/Select';
import SearchIcon from '@mui/icons-material/Search';
import ViewColumnIcon from '@mui/icons-material/ViewColumn';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { EmptyState } from '../common/EmptyState';
import { ErrorState } from '../common/ErrorState';
import { formatNumber } from '../../utils/currency';

export interface DataTableColumn<T> {
  id: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  width?: number | string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  /** Columns marked optional can be hidden from the column menu. */
  optional?: boolean;
  defaultHidden?: boolean;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  search?: {value: string;onChange: (value: string) => void;placeholder?: string;};
  toolbar?: React.ReactNode;
  selectable?: boolean;
  bulkActions?: (selectedIds: string[], clear: () => void) => React.ReactNode;
  onRowClick?: (row: T) => void;
  initialSort?: {columnId: string;direction: 'asc' | 'desc';};
  rowLabel?: string;
  dense?: boolean;
}

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'Nothing to show yet',
  emptyDescription,
  emptyAction,
  search,
  toolbar,
  selectable = false,
  bulkActions,
  onRowClick,
  initialSort,
  rowLabel = 'records',
  dense = false
}: DataTableProps<T>) {
  const [sort, setSort] = useState(initialSort ?? null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [selected, setSelected] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>(columns.filter((c) => c.defaultHidden).map((c) => c.id));
  const [columnMenu, setColumnMenu] = useState<HTMLElement | null>(null);

  const visibleColumns = columns.filter((c) => !hidden.includes(c.id));

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((c) => c.id === sort.columnId);
    if (!column?.sortValue) return rows;
    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const av = column.sortValue!(a);
      const bv = column.sortValue!(b);
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * factor;
      return String(av).localeCompare(String(bv)) * factor;
    });
  }, [rows, sort, columns]);

  const totalRows = sorted.length;
  const pageCount = Math.max(Math.ceil(totalRows / pageSize), 1);
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const toggleSort = (columnId: string) => {
    setSort((current) =>
    current?.columnId === columnId ?
    { columnId, direction: current.direction === 'asc' ? 'desc' : 'asc' } :
    { columnId, direction: 'asc' }
    );
  };

  const allOnPageSelected = pageRows.length > 0 && pageRows.every((row) => selected.includes(getRowId(row)));

  const togglePageSelection = () => {
    const ids = pageRows.map(getRowId);
    setSelected((current) =>
    allOnPageSelected ? current.filter((id) => !ids.includes(id)) : Array.from(new Set([...current, ...ids]))
    );
  };

  const showingFrom = totalRows === 0 ? 0 : safePage * pageSize + 1;
  const showingTo = Math.min(totalRows, safePage * pageSize + pageSize);

  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      {(search || toolbar) &&
      <Box
        component="form"
        autoComplete="off"
        onSubmit={(event: React.FormEvent) => event.preventDefault()}
        sx={{ p: 1.5 }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', md: 'center' }}
        >
          {search &&
          <TextField
            value={search.value}
            onChange={(event) => {
              search.onChange(event.target.value);
              setPage(0);
            }}
            placeholder={search.placeholder ?? 'Search…'}
            /* Chrome autofill fix: `new-password` is the strictest value
               Chrome respects for "never autofill here". Plain `off` is
               usually ignored by Chrome's heuristics (it sees the word
               "phone"/"email"/"name" in the placeholder and fills it in). */
            autoComplete="new-password"
            inputProps={{
              'aria-label': search.placeholder ?? 'Search',
              autoComplete: 'new-password',
            }}
            sx={{ minWidth: { md: 280 } }}
            InputProps={{
              startAdornment:
              <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>

            }} />

          }
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
            sx={{ ml: { md: 'auto' } }}>

              {toolbar}
              {columns.some((c) => c.optional) &&
            <Tooltip title="Show or hide columns">
                  <IconButton size="small" onClick={(event) => setColumnMenu(event.currentTarget)} aria-label="Columns">
                    <ViewColumnIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
            }
            </Stack>
          </Stack>
      </Box>
      }

      <Menu anchorEl={columnMenu} open={Boolean(columnMenu)} onClose={() => setColumnMenu(null)}>
        {columns.
        filter((c) => c.optional).
        map((column) =>
        <MenuItem
          key={column.id}
          onClick={() =>
          setHidden((current) =>
          current.includes(column.id) ? current.filter((id) => id !== column.id) : [...current, column.id]
          )
          }>
          
              <Checkbox size="small" checked={!hidden.includes(column.id)} sx={{ mr: 1, p: 0.25 }} />
              {column.label}
            </MenuItem>
        )}
      </Menu>

      {selectable && selected.length > 0 &&
      <>
          <Divider />
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 1.5, py: 1, bgcolor: 'action.hover' }}>
            <Typography variant="body2" fontWeight={600}>
              {selected.length} selected
            </Typography>
            {bulkActions?.(selected, () => setSelected([]))}
          </Stack>
        </>
      }

      <Divider />

      {error ?
      <ErrorState message={error} onRetry={onRetry} /> :

      <TableContainer sx={{ maxWidth: '100%' }}>
          <Table size={dense ? 'small' : 'medium'} stickyHeader>
            <TableHead>
              <TableRow>
                {selectable &&
              <TableCell padding="checkbox">
                    <Checkbox
                  size="small"
                  checked={allOnPageSelected}
                  indeterminate={!allOnPageSelected && pageRows.some((row) => selected.includes(getRowId(row)))}
                  onChange={togglePageSelection}
                  inputProps={{ 'aria-label': 'Select all rows on this page' }} />
                
                  </TableCell>
              }
                {visibleColumns.map((column) =>
              <TableCell key={column.id} align={column.align} sx={{ width: column.width }}>
                    {column.sortValue ?
                <TableSortLabel
                  active={sort?.columnId === column.id}
                  direction={sort?.columnId === column.id ? sort.direction : 'asc'}
                  onClick={() => toggleSort(column.id)}>
                  
                        {column.label}
                      </TableSortLabel> :

                column.label
                }
                  </TableCell>
              )}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading &&
            Array.from({ length: 6 }).map((_, index) =>
            <TableRow key={`skeleton-${index}`}>
                    {selectable &&
              <TableCell padding="checkbox">
                        <Skeleton variant="rectangular" width={18} height={18} />
                      </TableCell>
              }
                    {visibleColumns.map((column) =>
              <TableCell key={column.id}>
                        <Skeleton variant="text" width={column.align === 'right' ? 60 : '80%'} />
                      </TableCell>
              )}
                  </TableRow>
            )}

              {!loading &&
            pageRows.map((row) => {
              const id = getRowId(row);
              return (
                <TableRow
                  key={id}
                  hover
                  selected={selected.includes(id)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  sx={{ cursor: onRowClick ? 'pointer' : 'default' }}>
                  
                      {selectable &&
                  <TableCell padding="checkbox" onClick={(event) => event.stopPropagation()}>
                          <Checkbox
                      size="small"
                      checked={selected.includes(id)}
                      onChange={() =>
                      setSelected((current) =>
                      current.includes(id) ? current.filter((s) => s !== id) : [...current, id]
                      )
                      }
                      inputProps={{ 'aria-label': `Select row ${id}` }} />
                    
                        </TableCell>
                  }
                      {visibleColumns.map((column) =>
                  <TableCell key={column.id} align={column.align}>
                          {column.render(row)}
                        </TableCell>
                  )}
                    </TableRow>);

            })}
            </TableBody>
          </Table>

          {!loading && totalRows === 0 &&
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
        }
        </TableContainer>
      }

      {!error &&
      <>
          <Divider />
          <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
          sx={{ px: 1.5, py: 1 }}>
          
            <Typography variant="caption" color="text.secondary">
              {loading ?
            'Loading…' :
            `Showing ${formatNumber(showingFrom)}–${formatNumber(showingTo)} of ${formatNumber(
              totalRows
            )} ${rowLabel}`}
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center" justifyContent="flex-end">
              <Typography variant="caption" color="text.secondary">
                Rows
              </Typography>
              <Select
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(0);
              }}
              size="small"
              sx={{ minWidth: 72 }}
              inputProps={{ 'aria-label': 'Rows per page' }}>
              
                {[25, 50, 100].map((option) =>
              <MenuItem key={option} value={option}>
                    {option}
                  </MenuItem>
              )}
              </Select>
              <Box>
                <IconButton
                size="small"
                disabled={safePage === 0}
                onClick={() => setPage(safePage - 1)}
                aria-label="Previous page">
                
                  <ChevronLeftIcon fontSize="small" />
                </IconButton>
                <Typography component="span" variant="caption" sx={{ mx: 0.5 }}>
                  {safePage + 1} / {pageCount}
                </Typography>
                <IconButton
                size="small"
                disabled={safePage >= pageCount - 1}
                onClick={() => setPage(safePage + 1)}
                aria-label="Next page">
                
                  <ChevronRightIcon fontSize="small" />
                </IconButton>
              </Box>
            </Stack>
          </Stack>
        </>
      }
    </Paper>);

}