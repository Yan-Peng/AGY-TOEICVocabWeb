import { configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import flashcardsReducer, {
  importDeck,
  persistFlashcardsState,
  rateCard,
  restartSession,
} from './flashcardsSlice';

const persistenceMiddleware = createListenerMiddleware();

persistenceMiddleware.startListening({
  matcher: isAnyOf(importDeck, rateCard, restartSession),
  effect: async (_action, listenerApi) => {
    const state = listenerApi.getState() as RootState;
    await persistFlashcardsState(state.flashcards);
  },
});

export const store = configureStore({
  reducer: {
    flashcards: flashcardsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(persistenceMiddleware.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
