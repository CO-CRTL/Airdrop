import * as React from "react";
import { GridProps, SelectFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { AirdropClaim } from "./graphql/types";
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
export declare type AirdropClaimUpdateFormInputValues = {
    owner?: string;
    userId?: string;
    amount?: number;
    claimedAt?: string;
    status?: string;
    transactionHash?: string;
    burnMode?: string;
    coBurnAmount?: number;
    totalFeeAda?: number;
    windowIds?: string[];
};
export declare type AirdropClaimUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    amount?: ValidationFunction<number>;
    claimedAt?: ValidationFunction<string>;
    status?: ValidationFunction<string>;
    transactionHash?: ValidationFunction<string>;
    burnMode?: ValidationFunction<string>;
    coBurnAmount?: ValidationFunction<number>;
    totalFeeAda?: ValidationFunction<number>;
    windowIds?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type AirdropClaimUpdateFormOverridesProps = {
    AirdropClaimUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    amount?: PrimitiveOverrideProps<TextFieldProps>;
    claimedAt?: PrimitiveOverrideProps<TextFieldProps>;
    status?: PrimitiveOverrideProps<SelectFieldProps>;
    transactionHash?: PrimitiveOverrideProps<TextFieldProps>;
    burnMode?: PrimitiveOverrideProps<SelectFieldProps>;
    coBurnAmount?: PrimitiveOverrideProps<TextFieldProps>;
    totalFeeAda?: PrimitiveOverrideProps<TextFieldProps>;
    windowIds?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type AirdropClaimUpdateFormProps = React.PropsWithChildren<{
    overrides?: AirdropClaimUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    airdropClaim?: AirdropClaim;
    onSubmit?: (fields: AirdropClaimUpdateFormInputValues) => AirdropClaimUpdateFormInputValues;
    onSuccess?: (fields: AirdropClaimUpdateFormInputValues) => void;
    onError?: (fields: AirdropClaimUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: AirdropClaimUpdateFormInputValues) => AirdropClaimUpdateFormInputValues;
    onValidate?: AirdropClaimUpdateFormValidationValues;
} & React.CSSProperties>;
export default function AirdropClaimUpdateForm(props: AirdropClaimUpdateFormProps): React.ReactElement;
