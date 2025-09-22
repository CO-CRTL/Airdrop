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
export declare type WalletConnectionCreateFormInputValues = {
    owner?: string;
    userId?: string;
    walletAddress?: string;
    isConnected?: boolean;
    connectedAt?: string;
    lastTransactionHash?: string;
    expiresAt?: string;
};
export declare type WalletConnectionCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    walletAddress?: ValidationFunction<string>;
    isConnected?: ValidationFunction<boolean>;
    connectedAt?: ValidationFunction<string>;
    lastTransactionHash?: ValidationFunction<string>;
    expiresAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type WalletConnectionCreateFormOverridesProps = {
    WalletConnectionCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    walletAddress?: PrimitiveOverrideProps<TextFieldProps>;
    isConnected?: PrimitiveOverrideProps<SwitchFieldProps>;
    connectedAt?: PrimitiveOverrideProps<TextFieldProps>;
    lastTransactionHash?: PrimitiveOverrideProps<TextFieldProps>;
    expiresAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type WalletConnectionCreateFormProps = React.PropsWithChildren<{
    overrides?: WalletConnectionCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: WalletConnectionCreateFormInputValues) => WalletConnectionCreateFormInputValues;
    onSuccess?: (fields: WalletConnectionCreateFormInputValues) => void;
    onError?: (fields: WalletConnectionCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: WalletConnectionCreateFormInputValues) => WalletConnectionCreateFormInputValues;
    onValidate?: WalletConnectionCreateFormValidationValues;
} & React.CSSProperties>;
export default function WalletConnectionCreateForm(props: WalletConnectionCreateFormProps): React.ReactElement;
