import * as React from "react";
import { GridProps, SelectFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { ReferralReward } from "./graphql/types";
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
export declare type ReferralRewardUpdateFormInputValues = {
    owner?: string;
    referrerId?: string;
    referredId?: string;
    rewardAmount?: number;
    status?: string;
    createdAt?: string;
};
export declare type ReferralRewardUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    referrerId?: ValidationFunction<string>;
    referredId?: ValidationFunction<string>;
    rewardAmount?: ValidationFunction<number>;
    status?: ValidationFunction<string>;
    createdAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type ReferralRewardUpdateFormOverridesProps = {
    ReferralRewardUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    referrerId?: PrimitiveOverrideProps<TextFieldProps>;
    referredId?: PrimitiveOverrideProps<TextFieldProps>;
    rewardAmount?: PrimitiveOverrideProps<TextFieldProps>;
    status?: PrimitiveOverrideProps<SelectFieldProps>;
    createdAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type ReferralRewardUpdateFormProps = React.PropsWithChildren<{
    overrides?: ReferralRewardUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    referralReward?: ReferralReward;
    onSubmit?: (fields: ReferralRewardUpdateFormInputValues) => ReferralRewardUpdateFormInputValues;
    onSuccess?: (fields: ReferralRewardUpdateFormInputValues) => void;
    onError?: (fields: ReferralRewardUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: ReferralRewardUpdateFormInputValues) => ReferralRewardUpdateFormInputValues;
    onValidate?: ReferralRewardUpdateFormValidationValues;
} & React.CSSProperties>;
export default function ReferralRewardUpdateForm(props: ReferralRewardUpdateFormProps): React.ReactElement;
