import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import auditService from '../../services/auditService';

export const fetchAuditLogs = createAsyncThunk(
  'audit/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await auditService.getAll();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load audit logs');
    }
  }
);

export const fetchAuditLogById = createAsyncThunk(
  'audit/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      return await auditService.getById(id);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load audit log');
    }
  }
);

const initialState = {
  items: [],
  current: null,
  loading: false,
  error: null,
};

const auditSlice = createSlice({
  name: 'audit',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAuditLogs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAuditLogs.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchAuditLogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchAuditLogById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      });
  },
});

export const { clearError } = auditSlice.actions;

export default auditSlice.reducer;