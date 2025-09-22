import * as React from "react";
import { GridProps, SelectFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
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
export declare type ReferralRewardCreateFormInputValues = {
    owner?: string;
    referrerId?: string;
    referredId?: string;
    rewardAmount?: number;
    status?: string;
    createdAt?: string;
};
export declare type ReferralRewardCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    referrerId?: ValidationFunction<string>;
    referredId?: ValidationFunction<string>;
    rewardAmount?: ValidationFunction<number>;
    status?: ValidationFunction<string>;
    createdAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type ReferralRewardCreateFormOverridesProps = {
    ReferralRewardCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    referrerId?: PrimitiveOverrideProps<TextFieldProps>;
    referredId?: PrimitiveOverrideProps<TextFieldProps>;
    rewardAmount?: PrimitiveOverrideProps<TextFieldProps>;
    status?: PrimitiveOverrideProps<SelectFieldProps>;
    createdAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type ReferralRewardCreateFormProps = React.PropsWithChildren<{
    overrides?: ReferralRewardCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: ReferralRewardCreateFormInputValues) => ReferralRewardCreateFormInputValues;
    onSuccess?: (fields: ReferralRewardCreateFormInputValues) => void;
    onError?: (fields: ReferralRewardCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: ReferralRewardCreateFormInputValues) => ReferralRewardCreateFormInputValues;
    onValidate?: ReferralRewardCreateFormValidationValues;
} & React.CSSProperties>;
export default function ReferralRewardCreateForm(props: ReferralRewardCreateFormProps): React.ReactElement;
