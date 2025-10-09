import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { User } from "./graphql/types";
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
export declare type UserUpdateFormInputValues = {
    owner?: string;
    email?: string;
    username?: string;
    profilePicture?: string;
    totalCOEarned?: number;
    onlineTime?: number;
    cotOnlineCount?: number;
    walletAddress?: string;
    isStaking?: boolean;
    stakePoolId?: string;
    stakePoolName?: string;
    stakeAmount?: number;
    stakeEpochRegistered?: number;
    lastStakingCheck?: string;
};
export declare type UserUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    email?: ValidationFunction<string>;
    username?: ValidationFunction<string>;
    profilePicture?: ValidationFunction<string>;
    totalCOEarned?: ValidationFunction<number>;
    onlineTime?: ValidationFunction<number>;
    cotOnlineCount?: ValidationFunction<number>;
    walletAddress?: ValidationFunction<string>;
    isStaking?: ValidationFunction<boolean>;
    stakePoolId?: ValidationFunction<string>;
    stakePoolName?: ValidationFunction<string>;
    stakeAmount?: ValidationFunction<number>;
    stakeEpochRegistered?: ValidationFunction<number>;
    lastStakingCheck?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type UserUpdateFormOverridesProps = {
    UserUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    email?: PrimitiveOverrideProps<TextFieldProps>;
    username?: PrimitiveOverrideProps<TextFieldProps>;
    profilePicture?: PrimitiveOverrideProps<TextFieldProps>;
    totalCOEarned?: PrimitiveOverrideProps<TextFieldProps>;
    onlineTime?: PrimitiveOverrideProps<TextFieldProps>;
    cotOnlineCount?: PrimitiveOverrideProps<TextFieldProps>;
    walletAddress?: PrimitiveOverrideProps<TextFieldProps>;
    isStaking?: PrimitiveOverrideProps<SwitchFieldProps>;
    stakePoolId?: PrimitiveOverrideProps<TextFieldProps>;
    stakePoolName?: PrimitiveOverrideProps<TextFieldProps>;
    stakeAmount?: PrimitiveOverrideProps<TextFieldProps>;
    stakeEpochRegistered?: PrimitiveOverrideProps<TextFieldProps>;
    lastStakingCheck?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type UserUpdateFormProps = React.PropsWithChildren<{
    overrides?: UserUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    user?: User;
    onSubmit?: (fields: UserUpdateFormInputValues) => UserUpdateFormInputValues;
    onSuccess?: (fields: UserUpdateFormInputValues) => void;
    onError?: (fields: UserUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: UserUpdateFormInputValues) => UserUpdateFormInputValues;
    onValidate?: UserUpdateFormValidationValues;
} & React.CSSProperties>;
export default function UserUpdateForm(props: UserUpdateFormProps): React.ReactElement;
