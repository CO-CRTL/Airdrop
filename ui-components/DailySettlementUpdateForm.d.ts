import * as React from "react";
import { GridProps, SelectFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { DailySettlement } from "./graphql/types";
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
export declare type DailySettlementUpdateFormInputValues = {
    date?: string;
    totalUsers?: number;
    totalCOEarned?: number;
    totalSteps?: number;
    totalClicks?: number;
    settlementStatus?: string;
    s3Bucket?: string;
    s3Key?: string;
    transactionHash?: string;
    processedAt?: string;
};
export declare type DailySettlementUpdateFormValidationValues = {
    date?: ValidationFunction<string>;
    totalUsers?: ValidationFunction<number>;
    totalCOEarned?: ValidationFunction<number>;
    totalSteps?: ValidationFunction<number>;
    totalClicks?: ValidationFunction<number>;
    settlementStatus?: ValidationFunction<string>;
    s3Bucket?: ValidationFunction<string>;
    s3Key?: ValidationFunction<string>;
    transactionHash?: ValidationFunction<string>;
    processedAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type DailySettlementUpdateFormOverridesProps = {
    DailySettlementUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    date?: PrimitiveOverrideProps<TextFieldProps>;
    totalUsers?: PrimitiveOverrideProps<TextFieldProps>;
    totalCOEarned?: PrimitiveOverrideProps<TextFieldProps>;
    totalSteps?: PrimitiveOverrideProps<TextFieldProps>;
    totalClicks?: PrimitiveOverrideProps<TextFieldProps>;
    settlementStatus?: PrimitiveOverrideProps<SelectFieldProps>;
    s3Bucket?: PrimitiveOverrideProps<TextFieldProps>;
    s3Key?: PrimitiveOverrideProps<TextFieldProps>;
    transactionHash?: PrimitiveOverrideProps<TextFieldProps>;
    processedAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type DailySettlementUpdateFormProps = React.PropsWithChildren<{
    overrides?: DailySettlementUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    dailySettlement?: DailySettlement;
    onSubmit?: (fields: DailySettlementUpdateFormInputValues) => DailySettlementUpdateFormInputValues;
    onSuccess?: (fields: DailySettlementUpdateFormInputValues) => void;
    onError?: (fields: DailySettlementUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: DailySettlementUpdateFormInputValues) => DailySettlementUpdateFormInputValues;
    onValidate?: DailySettlementUpdateFormValidationValues;
} & React.CSSProperties>;
export default function DailySettlementUpdateForm(props: DailySettlementUpdateFormProps): React.ReactElement;
