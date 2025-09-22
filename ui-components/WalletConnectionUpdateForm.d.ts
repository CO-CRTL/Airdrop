import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { WalletConnection } from "./graphql/types";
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
export declare type WalletConnectionUpdateFormInputValues = {
    owner?: string;
    userId?: string;
    walletAddress?: string;
    isConnected?: boolean;
    connectedAt?: string;
    lastTransactionHash?: string;
    expiresAt?: string;
};
export declare type WalletConnectionUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    walletAddress?: ValidationFunction<string>;
    isConnected?: ValidationFunction<boolean>;
    connectedAt?: ValidationFunction<string>;
    lastTransactionHash?: ValidationFunction<string>;
    expiresAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type WalletConnectionUpdateFormOverridesProps = {
    WalletConnectionUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    walletAddress?: PrimitiveOverrideProps<TextFieldProps>;
    isConnected?: PrimitiveOverrideProps<SwitchFieldProps>;
    connectedAt?: PrimitiveOverrideProps<TextFieldProps>;
    lastTransactionHash?: PrimitiveOverrideProps<TextFieldProps>;
    expiresAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type WalletConnectionUpdateFormProps = React.PropsWithChildren<{
    overrides?: WalletConnectionUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    walletConnection?: WalletConnection;
    onSubmit?: (fields: WalletConnectionUpdateFormInputValues) => WalletConnectionUpdateFormInputValues;
    onSuccess?: (fields: WalletConnectionUpdateFormInputValues) => void;
    onError?: (fields: WalletConnectionUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: WalletConnectionUpdateFormInputValues) => WalletConnectionUpdateFormInputValues;
    onValidate?: WalletConnectionUpdateFormValidationValues;
} & React.CSSProperties>;
export default function WalletConnectionUpdateForm(props: WalletConnectionUpdateFormProps): React.ReactElement;
