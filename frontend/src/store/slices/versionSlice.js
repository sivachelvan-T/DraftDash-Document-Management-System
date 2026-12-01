import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import versionService from '../../services/versionService';

export const fetchVersions = createAsyncThunk(
  'versions/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await versionService.getAll();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load versions');
    }
  }
);

export const fetchVersionById = createAsyncThunk(
  'versions/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      return await versionService.getById(id);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load version');
    }
  }
);

export const createVersion = createAsyncThunk(
  'versions/create',
  async (data, { rejectWithValue }) => {
    try {
      return await versionService.create(data);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create version');
    }
  }
);

export const deleteVersion = createAsyncThunk(
  'versions/delete',
  async (id, { rejectWithValue }) => {
    try {
      await versionService.remove(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete version');
    }
  }
);

const initialState = {
  items: [],
  current: null,
  loading: false,
  error: null,
};

const versionSlice = createSlice({
  name: 'versions',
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
      .addCase(fetchVersions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVersions.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchVersions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchVersionById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(createVersion.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(deleteVersion.fulfilled, (state, action) => {
        state.items = state.items.filter((v) => v.id !== action.payload);
      });
  },
});

export const { clearCurrent, clearError } = versionSlice.actions;

export default versionSlice.reducer;