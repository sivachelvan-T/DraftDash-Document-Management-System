import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import reviewService from '../../services/reviewService';

export const fetchReviews = createAsyncThunk(
  'reviews/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await reviewService.getAll();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load reviews');
    }
  }
);

export const fetchReviewById = createAsyncThunk(
  'reviews/fetchById',
  async (id, { rejectWithValue }) => {
    try {
      return await reviewService.getById(id);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load review');
    }
  }
);

export const createReview = createAsyncThunk(
  'reviews/create',
  async (data, { rejectWithValue }) => {
    try {
      return await reviewService.create(data);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create review');
    }
  }
);

export const submitForReview = createAsyncThunk(
  'reviews/submitForReview',
  async (documentId, { rejectWithValue }) => {
    try {
      return await reviewService.submitForReview(documentId);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to submit for review');
    }
  }
);

export const updateReviewDecision = createAsyncThunk(
  'reviews/updateDecision',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await reviewService.updateDecision(id, data);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update decision');
    }
  }
);

export const deleteReview = createAsyncThunk(
  'reviews/delete',
  async (id, { rejectWithValue }) => {
    try {
      await reviewService.remove(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete review');
    }
  }
);

export const fetchPendingReviews = createAsyncThunk(
  'reviews/fetchPending',
  async (_, { rejectWithValue }) => {
    try {
      return await reviewService.getPending();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load pending reviews');
    }
  }
);

export const fetchAllPendingReviews = createAsyncThunk(
  'reviews/fetchAllPending',
  async (_, { rejectWithValue }) => {
    try {
      return await reviewService.getAllPending();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to load pending reviews');
    }
  }
);

export const escalateReview = createAsyncThunk(
  'reviews/escalate',
  async ({ id, newReviewerId }, { rejectWithValue }) => {
    try {
      return await reviewService.escalate(id, newReviewerId);
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to escalate review');
    }
  }
);

const initialState = {
  items: [],
  current: null,
  loading: false,
  error: null,
};

const reviewSlice = createSlice({
  name: 'reviews',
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
      .addCase(fetchReviews.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReviews.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchReviews.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchReviewById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(createReview.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(updateReviewDecision.fulfilled, (state, action) => {
        state.items = state.items.map((r) =>
          r.id === action.payload.id ? action.payload : r
        );
      })
      .addCase(deleteReview.fulfilled, (state, action) => {
        state.items = state.items.filter((r) => r.id !== action.payload);
      })
      .addCase(fetchPendingReviews.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchAllPendingReviews.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(escalateReview.fulfilled, (state, action) => {
        state.items = state.items.map((r) =>
          r.id === action.payload.id ? action.payload : r
        );
      });
  },
});

export const { clearCurrent, clearError } = reviewSlice.actions;

export default reviewSlice.reducer;