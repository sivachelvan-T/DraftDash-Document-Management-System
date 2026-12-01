import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import workspaceService from '../../services/workspaceService';

export const fetchWorkspaces = createAsyncThunk(
  'workspaces/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await workspaceService.getAll();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load workspaces');
    }
  }
);

export const fetchWorkspaceById = createAsyncThunk(
  'workspaces/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      return await workspaceService.getById(id);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load workspace');
    }
  }
);

export const createWorkspace = createAsyncThunk(
  'workspaces/create',
  async (data, { rejectWithValue }) => {
    try {
      return await workspaceService.create(data);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create workspace');
    }
  }
);

export const updateWorkspace = createAsyncThunk(
  'workspaces/update',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await workspaceService.update(id, data);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update workspace');
    }
  }
);

export const deleteWorkspace = createAsyncThunk(
  'workspaces/delete',
  async (id, { rejectWithValue }) => {
    try {
      await workspaceService.remove(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete workspace');
    }
  }
);

const initialState = {
  items: [],
  current: null,
  loading: false,
  error: null,
};

const workspaceSlice = createSlice({
  name: 'workspaces',
  initialState,
  reducers: {
    clearCurrent: (state) => {
      state.current = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWorkspaces.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWorkspaces.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchWorkspaces.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchWorkspaceById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWorkspaceById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchWorkspaceById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createWorkspace.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateWorkspace.fulfilled, (state, action) => {
        state.items = state.items.map((w) =>
          w.id === action.payload.id ? action.payload : w
        );
        if (state.current && state.current.id === action.payload.id) {
          state.current = action.payload;
        }
      })
      .addCase(deleteWorkspace.fulfilled, (state, action) => {
        state.items = state.items.filter((w) => w.id !== action.payload);
      });
  },
});

export const { clearCurrent, clearError } = workspaceSlice.actions;

export default workspaceSlice.reducer;