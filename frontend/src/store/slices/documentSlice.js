import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import documentService from '../../services/documentService';

export const fetchDocuments = createAsyncThunk(
  'documents/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await documentService.getAll();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load documents');
    }
  }
);

export const fetchDocumentById = createAsyncThunk(
  'documents/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      return await documentService.getById(id);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load document');
    }
  }
);

export const createDocument = createAsyncThunk(
  'documents/create',
  async (data, { rejectWithValue }) => {
    try {
      return await documentService.create(data);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create document');
    }
  }
);

export const updateDocument = createAsyncThunk(
  'documents/update',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await documentService.update(id, data);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update document');
    }
  }
);

export const deleteDocument = createAsyncThunk(
  'documents/delete',
  async (id, { rejectWithValue }) => {
    try {
      await documentService.remove(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete document');
    }
  }
);

export const submitDocument = createAsyncThunk(
  'documents/submit',
  async (id, { rejectWithValue }) => {
    try {
      return await documentService.submit(id);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to submit document');
    }
  }
);

export const retractDocument = createAsyncThunk(
  'documents/retract',
  async (id, { rejectWithValue }) => {
    try {
      return await documentService.retract(id);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to retract document');
    }
  }
);

export const archiveDocument = createAsyncThunk(
  'documents/archive',
  async (id, { rejectWithValue }) => {
    try {
      return await documentService.archive(id);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to archive document');
    }
  }
);

const initialState = {
  items: [],
  current: null,
  loading: false,
  error: null,
};

const documentSlice = createSlice({
  name: 'documents',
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
      .addCase(fetchDocuments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDocuments.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchDocuments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchDocumentById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDocumentById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchDocumentById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createDocument.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateDocument.fulfilled, (state, action) => {
        state.items = state.items.map((d) =>
          d.id === action.payload.id ? action.payload : d
        );
        if (state.current && state.current.id === action.payload.id) {
          state.current = action.payload;
        }
      })
      .addCase(deleteDocument.fulfilled, (state, action) => {
        state.items = state.items.filter((d) => d.id !== action.payload);
      })
      .addCase(submitDocument.fulfilled, (state, action) => {
        state.items = state.items.map((d) =>
          d.id === action.payload.id ? action.payload : d
        );
        if (state.current && state.current.id === action.payload.id) {
          state.current = action.payload;
        }
      })
      .addCase(retractDocument.fulfilled, (state, action) => {
        state.items = state.items.map((d) =>
          d.id === action.payload.id ? action.payload : d
        );
        if (state.current && state.current.id === action.payload.id) {
          state.current = action.payload;
        }
      })
      .addCase(archiveDocument.fulfilled, (state, action) => {
        state.items = state.items.map((d) =>
          d.id === action.payload.id ? action.payload : d
        );
        if (state.current && state.current.id === action.payload.id) {
          state.current = action.payload;
        }
      });
  },
});

export const { clearCurrent, clearError } = documentSlice.actions;

export default documentSlice.reducer;