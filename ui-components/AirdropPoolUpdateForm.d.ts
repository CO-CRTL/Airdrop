import * as React from "react";
import { GridProps, TextFieldProps } from "@aws-amplify/ui-react";
import { AirdropPool } from "./graphql/types";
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
export declare type AirdropPoolUpdateFormInputValues = {
    owner?: string;
    windowId?: string;
    tokenPolicyId?: string;
    tokenName?: string;
    amountAda?: number;
    createdAt?: string;
};
export declare type AirdropPoolUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    windowId?: ValidationFunction<string>;
    tokenPolicyId?: ValidationFunction<string>;
    tokenName?: ValidationFunction<string>;
    amountAda?: ValidationFunction<number>;
    createdAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type AirdropPoolUpdateFormOverridesProps = {
    AirdropPoolUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    windowId?: PrimitiveOverrideProps<TextFieldProps>;
    tokenPolicyId?: PrimitiveOverrideProps<TextFieldProps>;
    tokenName?: PrimitiveOverrideProps<TextFieldProps>;
    amountAda?: PrimitiveOverrideProps<TextFieldProps>;
    createdAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type AirdropPoolUpdateFormProps = React.PropsWithChildren<{
    overrides?: AirdropPoolUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    airdropPool?: AirdropPool;
    onSubmit?: (fields: AirdropPoolUpdateFormInputValues) => AirdropPoolUpdateFormInputValues;
    onSuccess?: (fields: AirdropPoolUpdateFormInputValues) => void;
    onError?: (fields: AirdropPoolUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: AirdropPoolUpdateFormInputValues) => AirdropPoolUpdateFormInputValues;
    onValidate?: AirdropPoolUpdateFormValidationValues;
} & React.CSSProperties>;
export default function AirdropPoolUpdateForm(props: AirdropPoolUpdateFormProps): React.ReactElement;
