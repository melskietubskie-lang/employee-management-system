import { Button, CloseButton, Dialog, Portal, Text } from '@chakra-ui/react'

interface ConfirmDialogProps {
    open: boolean
    title: string
    description: string
    confirmLabel?: string
    loading?: boolean
    onClose: () => void
    onConfirm: () => void | Promise<void>
}

export default function ConfirmDialog({ open, title, description, confirmLabel = 'Confirm', loading = false, onClose, onConfirm }: ConfirmDialogProps) {
    return (
        <Dialog.Root open={open} onOpenChange={(details) => { if (!details.open && !loading) onClose() }} placement='center' role='alertdialog'>
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner px='1rem'>
                    <Dialog.Content maxW='26rem' borderRadius='sm'>
                        <Dialog.Header>
                            <Dialog.Title fontSize='1.125rem'>{title}</Dialog.Title>
                        </Dialog.Header>
                        <Dialog.Body>
                            <Text fontSize='0.875rem' color='fg.muted'>{description}</Text>
                        </Dialog.Body>
                        <Dialog.Footer gap='0.5rem'>
                            <Button type='button' variant='outline' size='sm' onClick={onClose} disabled={loading}>Cancel</Button>
                            <Button type='button' size='sm' colorPalette='red' loading={loading} onClick={() => { void onConfirm() }}>
                                {confirmLabel}
                            </Button>
                        </Dialog.Footer>
                        <Dialog.CloseTrigger asChild>
                            <CloseButton size='sm' />
                        </Dialog.CloseTrigger>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}
