// Placeholder for toast notifications
// In a full implementation, this would use @radix-ui/react-toast

export function Toaster() {
  return null;
}

export function useToast() {
  return {
    toast: ({ title, description }: { title: string; description?: string }) => {
      console.log('Toast:', title, description);
    },
  };
}
