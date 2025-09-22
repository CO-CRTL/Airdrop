import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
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
export declare type BondCreateFormInputValues = {
    owner?: string;
    userId?: string;
    bondedUserId?: string;
    bondedUserName?: string;
    isOnline?: boolean;
    createdAt?: string;
};
export declare type BondCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    bondedUserId?: ValidationFunction<string>;
    bondedUserName?: ValidationFunction<string>;
    isOnline?: ValidationFunction<boolean>;
    createdAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type BondCreateFormOverridesProps = {
    BondCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    bondedUserId?: PrimitiveOverrideProps<TextFieldProps>;
    bondedUserName?: PrimitiveOverrideProps<TextFieldProps>;
    isOnline?: PrimitiveOverrideProps<SwitchFieldProps>;
    createdAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type BondCreateFormProps = React.PropsWithChildren<{
    overrides?: BondCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: BondCreateFormInputValues) => BondCreateFormInputValues;
    onSuccess?: (fields: BondCreateFormInputValues) => void;
    onError?: (fields: BondCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: BondCreateFormInputValues) => BondCreateFormInputValues;
    onValidate?: BondCreateFormValidationValues;
} & React.CSSProperties>;
export default function BondCreateForm(props: BondCreateFormProps): React.ReactElement;
