import * as React from "react";
import { GridProps, TextFieldProps } from "@aws-amplify/ui-react";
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
export declare type AirdropPoolCreateFormInputValues = {
    owner?: string;
    windowId?: string;
    tokenPolicyId?: string;
    tokenName?: string;
    amountAda?: number;
    createdAt?: string;
};
export declare type AirdropPoolCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    windowId?: ValidationFunction<string>;
    tokenPolicyId?: ValidationFunction<string>;
    tokenName?: ValidationFunction<string>;
    amountAda?: ValidationFunction<number>;
    createdAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type AirdropPoolCreateFormOverridesProps = {
    AirdropPoolCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    windowId?: PrimitiveOverrideProps<TextFieldProps>;
    tokenPolicyId?: PrimitiveOverrideProps<TextFieldProps>;
    tokenName?: PrimitiveOverrideProps<TextFieldProps>;
    amountAda?: PrimitiveOverrideProps<TextFieldProps>;
    createdAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type AirdropPoolCreateFormProps = React.PropsWithChildren<{
    overrides?: AirdropPoolCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: AirdropPoolCreateFormInputValues) => AirdropPoolCreateFormInputValues;
    onSuccess?: (fields: AirdropPoolCreateFormInputValues) => void;
    onError?: (fields: AirdropPoolCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: AirdropPoolCreateFormInputValues) => AirdropPoolCreateFormInputValues;
    onValidate?: AirdropPoolCreateFormValidationValues;
} & React.CSSProperties>;
export default function AirdropPoolCreateForm(props: AirdropPoolCreateFormProps): React.ReactElement;
