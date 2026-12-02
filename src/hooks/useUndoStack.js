import { useCallback, useState } from "react";

// سجل تراجع/إعادة بسيط لمصفوفة الأقسام.
export default function useUndoStack() {
  const [stack, setStack] = useState({ past: [], present: null, future: [] });

  const reset = useCallback((next) => setStack({ past: [], present: next, future: [] }), []);

  const commit = useCallback((next) => {
    setStack((current) => ({
      past: [...current.past, current.present].slice(-40),
      present: next,
      future: [],
    }));
  }, []);

  const undo = useCallback(() => {
    setStack((current) => {
      if (!current.past.length) return current;
      return {
        past: current.past.slice(0, -1),
        present: current.past[current.past.length - 1],
        future: [current.present, ...current.future].slice(0, 40),
      };
    });
  }, []);

  const redo = useCallback(() => {
    setStack((current) => {
      if (!current.future.length) return current;
      return {
        past: [...current.past, current.present].slice(-40),
        present: current.future[0],
        future: current.future.slice(1),
      };
    });
  }, []);

  return {
    sections: stack.present,
    reset,
    commit,
    undo,
    redo,
    canUndo: stack.past.length > 0,
    canRedo: stack.future.length > 0,
  };
}