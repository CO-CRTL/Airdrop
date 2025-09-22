import * as React from "react";
import { GridProps, SelectFieldProps, TextAreaFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
export declare type EscapeHatchProps = {
    [elementHierarchy: string]: Record<string, unknown>;
} | null;
export declare type VariantValues = {
    [key: string]: string;
};
export declare type Variant = {
    variantValues: VariantValues;
    overrides: EscapeHatchProps;
};
export declare type ValidationResponse = {
    hasError: boolean;
    errorMessage?: string;
};
export declare type ValidationFunction<T> = (value: T, validationResponse: ValidationResponse) => ValidationResponse | Promise<ValidationResponse>;
export declare type ClickDataCreateFormInputValues = {
    owner?: string;
    userId?: string;
    type?: string;
    timestamp?: string;
    metadata?: string;
};
export declare type ClickDataCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    type?: ValidationFunction<string>;
    timestamp?: ValidationFunction<string>;
    metadata?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type ClickDataCreateFormOverridesProps = {
    ClickDataCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    type?: PrimitiveOverrideProps<SelectFieldProps>;
    timestamp?: PrimitiveOverrideProps<TextFieldProps>;
    metadata?: PrimitiveOverrideProps<TextAreaFieldProps>;
} & EscapeHatchProps;
export declare type ClickDataCreateFormProps = React.PropsWithChildren<{
    overrides?: ClickDataCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: ClickDataCreateFormInputValues) => ClickDataCreateFormInputValues;
    onSuccess?: (fields: ClickDataCreateFormInputValues) => void;
    onError?: (fields: ClickDataCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: ClickDataCreateFormInputValues) => ClickDataCreateFormInputValues;
    onValidate?: ClickDataCreateFormValidationValues;
} & React.CSSProperties>;
export default function ClickDataCreateForm(props: ClickDataCreateFormProps): React.ReactElement;
