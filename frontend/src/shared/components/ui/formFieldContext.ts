import { createContext, useContext } from 'react'

export interface FormFieldContextValue {
  id?: string
  describedBy?: string
  invalid: boolean
  required: boolean
}

export const FormFieldContext = createContext<FormFieldContextValue>({
  invalid: false,
  required: false,
})

export function useFormField(): FormFieldContextValue {
  return useContext(FormFieldContext)
}
